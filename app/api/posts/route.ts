import { NextRequest, NextResponse } from "next/server";
import { getAllPosts, insertPost } from "@/lib/db";

// GET /api/posts - Get all posts, sorted newest first
export async function GET() {
  try {
    const { posts, isMongo } = await getAllPosts();
    return NextResponse.json(
      { 
        success: true, 
        isMongoFallback: !isMongo,
        data: posts 
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: "Failed to fetch posts: " + error.message },
      { status: 500 }
    );
  }
}

// POST /api/posts - Create a new post
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, author, language, code, description } = body;

    // Strict validation
    if (!title || typeof title !== "string" || title.trim() === "") {
      return NextResponse.json(
        { success: false, error: "Title is required and must not be empty" },
        { status: 400 }
      );
    }
    if (!author || typeof author !== "string" || author.trim() === "") {
      return NextResponse.json(
        { success: false, error: "Author Name is required and must not be empty" },
        { status: 400 }
      );
    }
    if (!language || typeof language !== "string" || language.trim() === "") {
      return NextResponse.json(
        { success: false, error: "Programming Language selection is required" },
        { status: 400 }
      );
    }
    if (!code || typeof code !== "string" || code.trim() === "") {
      return NextResponse.json(
        { success: false, error: "Code content is required and must not be empty" },
        { status: 400 }
      );
    }

    // Input sanitization / basic safety
    const sanitizedTitle = title.replace(/<[^>]*>/g, "").trim();
    const sanitizedAuthor = author.replace(/<[^>]*>/g, "").trim();
    const sanitizedDesc = (description || "").replace(/<[^>]*>/g, "").trim();

    const { post, isMongo } = await insertPost({
      title: sanitizedTitle,
      author: sanitizedAuthor,
      language: language.trim(),
      code: code, // Keep code indentation and special programming chars
      description: sanitizedDesc
    });

    return NextResponse.json(
      { 
        success: true, 
        isMongoFallback: !isMongo,
        data: post,
        message: "Practical post created successfully!" 
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: "Failed to save post: " + error.message },
      { status: 500 }
    );
  }
}
