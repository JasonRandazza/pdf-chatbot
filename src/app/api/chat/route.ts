import { NextRequest } from "next/server";
import { Pinecone } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";
import { OpenAIEmbeddings, ChatOpenAI } from "@langchain/openai";
import { createUIMessageStreamResponse } from "ai";
import { toUIMessageStream } from "@ai-sdk/langchain";
import { UIMessage, TextUIPart } from "ai";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { Document } from "@langchain/core/documents";
// Local helper since langchain/util/document import is unstable across versions
const formatDocumentsAsString = (documents: Document[]) => documents.map((doc) => doc.pageContent).join("\n\n");

export async function POST(request: NextRequest) {
  try {
    const { messages }: { messages: UIMessage[] } = await request.json();
    const getMessageContent = (m: UIMessage) => {
      if (m.parts) {
        return m.parts
          .filter((part): part is TextUIPart => part.type === "text")
          .map(part => part.text)
          .join("");
      }
      return (m as { content?: string }).content || "";
    };

    const lastMessage = getMessageContent(messages[messages.length - 1]);

    // Convert chat history to LangChain messages (excluding the last one)
    const chatHistory = messages.slice(0, -1).map((m: UIMessage) => 
      m.role === "user" ? new HumanMessage(getMessageContent(m)) : new AIMessage(getMessageContent(m))
    );

    const pinecone = new Pinecone();
    const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX_NAME!);

    const vectorStore = await PineconeStore.fromExistingIndex(
      new OpenAIEmbeddings(),
      { pineconeIndex }
    );

    const retriever = vectorStore.asRetriever();
    
    // Use gpt-4o-mini for efficiency by default
    const model = new ChatOpenAI({
      modelName: "gpt-4o-mini",
      streaming: true,
      temperature: 0,
    });

    // 1. Condense Question Prompt: Rephrases follow-up questions to be standalone
    const condenseQuestionPrompt = ChatPromptTemplate.fromMessages([
      ["system", "Given the following conversation and a follow up question, rephrase the follow up question to be a standalone question, in its original language."],
      new MessagesPlaceholder("chat_history"),
      ["human", "{question}"],
    ]);

    // 2. Answering Prompt: Uses the retrieved context to answer
    const answerPrompt = ChatPromptTemplate.fromMessages([
      ["system", "You are an expert AI document assistant. Answer the user's question based ONLY on the provided context. If the answer isn't in the context, politely say you don't know based on the provided document. Keep answers concise and professional.\n\nContext:\n{context}"],
      new MessagesPlaceholder("chat_history"),
      ["human", "{question}"],
    ]);

    // Chain execution
    const standaloneQuestionChain = RunnableSequence.from([
      condenseQuestionPrompt,
      model,
      new StringOutputParser(),
    ]);

    const retrievalChain = RunnableSequence.from([
      (input) => input.standalone_question,
      retriever,
      formatDocumentsAsString,
    ]);

    const answerChain = RunnableSequence.from([
      {
        context: retrievalChain,
        question: (input) => input.original_question,
        chat_history: (input) => input.chat_history,
      },
      answerPrompt,
      model,
    ]);

    // Full Conversational RAG Chain
    const conversationalRAGChain = RunnableSequence.from([
      {
        standalone_question: standaloneQuestionChain,
        original_question: (input) => input.question,
        chat_history: (input) => input.chat_history,
      },
      answerChain,
    ]);

    const stream = await conversationalRAGChain.stream({
      question: lastMessage,
      chat_history: chatHistory,
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream(stream),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
    console.error("Chat error:", error);
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
