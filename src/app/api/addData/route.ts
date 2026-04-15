import { WebPDFLoader } from "@langchain/community/document_loaders/web/pdf";
import { NextRequest, NextResponse } from "next/server";
import { Pinecone } from "@pinecone-database/pinecone";
import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

export async function POST(request: NextRequest) {
  try {
    const data = await request.formData();
    const file: File | null = data.get("file") as unknown as File;

    if (!file) {
      return NextResponse.json({ success: false, error: "No file provided" }, { status: 400 });
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json({ success: false, error: "Invalid file type. Only PDF is supported." }, { status: 400 });
    }

    // Use WebPDFLoader for better blob/file handling in web environments
    const pdfLoader = new WebPDFLoader(file);
    const docs = await pdfLoader.load();

    // Use a more robust text splitter
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });

    const splitDocuments = await textSplitter.splitDocuments(docs);

    const pinecone = new Pinecone();
    const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX_NAME!);

    // Index the documents
    await PineconeStore.fromDocuments(splitDocuments, new OpenAIEmbeddings(), {
      pineconeIndex,
    });

    return NextResponse.json({ success: true, count: splitDocuments.length });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
    console.error("Error adding data:", error);
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}
