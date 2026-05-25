import { NextRequest, NextResponse } from "next/server";
import { getPost, deletePostById, updatePostById } from "@/lib/db";

type RouteParams = {
  params: Promise<{ id: string }>;
};

// GET /api/posts/:id - Fetch a single post
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { post, isMongo } = await getPost(id);

    if (!post) {
      return NextResponse.json(
        { success: false, error: "Snippet not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { 
        success: true, 
        isMongoFallback: !isMongo,
        data: post 
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: "Failed to retrieve snippet: " + error.message },
      { status: 500 }
    );
  }
}

// PUT /api/posts/:id - Update a post
export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await req.json();

    // Validate partial inputs
    const updates: any = {};
    if (body.title !== undefined) {
      if (typeof body.title !== "string" || body.title.trim() === "") {
        return NextResponse.json({ success: false, error: "Title cannot be empty" }, { status: 400 });
      }
      updates.title = body.title.replace(/<[^>]*>/g, "").trim();
    }
    if (body.author !== undefined) {
      if (typeof body.author !== "string" || body.author.trim() === "") {
        return NextResponse.json({ success: false, error: "Author Name cannot be empty" }, { status: 400 });
      }
      updates.author = body.author.replace(/<[^>]*>/g, "").trim();
    }
    if (body.language !== undefined) {
      if (typeof body.language !== "string" || body.language.trim() === "") {
        return NextResponse.json({ success: false, error: "Language cannot be empty" }, { status: 400 });
      }
      updates.language = body.language.trim();
    }
    if (body.code !== undefined) {
      if (typeof body.code !== "string" || body.code.trim() === "") {
        return NextResponse.json({ success: false, error: "Code block cannot be empty" }, { status: 400 });
      }
      updates.code = body.code;
    }
    if (body.description !== undefined) {
      updates.description = typeof body.description === "string" 
        ? body.description.replace(/<[^>]*>/g, "").trim() 
        : "";
    }

    const { post, isMongo } = await updatePostById(id, updates);

    if (!post) {
      return NextResponse.json(
        { success: false, error: "Snippet not found to update" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { 
        success: true, 
        isMongoFallback: !isMongo,
        data: post,
        message: "Snippet updated successfully!" 
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: "Failed to update snippet: " + error.message },
      { status: 500 }
    );
  }
}

// DELETE /api/posts/:id - Delete a post
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { success, isMongo } = await deletePostById(id);

    if (!success) {
      return NextResponse.json(
        { success: false, error: "Snippet not found to delete" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { 
        success: true, 
        isMongoFallback: !isMongo,
        message: "Snippet deleted successfully" 
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: "Failed to delete snippet: " + error.message },
      { status: 500 }
    );
  }
}
