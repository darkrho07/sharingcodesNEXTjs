import mongoose from "mongoose";
import fs from "fs";
import path from "path";

// Define TypeScript interfaces for our Post
export interface IPost {
  _id?: string;
  id?: string; // fallback for local server
  title: string;
  author: string;
  language: string;
  code: string;
  description: string;
  createdAt: string;
}

// 1. Mongoose schema & model definition
const PostSchema = new mongoose.Schema({
  title: { type: String, required: true },
  author: { type: String, required: true },
  language: { type: String, required: true },
  code: { type: String, required: true },
  description: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now }
});

// To prevent compiling model multiple times in Next.js HMR/reloads
const MongoPost = mongoose.models.Post || mongoose.model("Post", PostSchema);

// 2. Local File Fallback Helpers
const LOCAL_DB_DIR = path.join(process.cwd(), "data");
const LOCAL_DB_PATH = path.join(LOCAL_DB_DIR, "posts.json");

// Generate initial sample data so the app looks beautiful right away
const INITIAL_DEMO_POSTS: IPost[] = [
  {
    id: "demo-1",
    _id: "demo-1",
    title: "Binary Search Algorithm Implementation",
    author: "Alex Rivera",
    language: "Python",
    code: `def binary_search(arr, target):
    low = 0
    high = len(arr) - 1
    
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
            
    return -1`,
    description: "An efficient implementation of the binary search algorithm in Python. Time complexity is O(log n). Requires a sorted array.",
    createdAt: "2026-05-24T10:00:00.000Z"
  },
  {
    id: "demo-2",
    _id: "demo-2",
    title: "GUI Programming with Swing - Basic Frame",
    author: "David Kumar",
    language: "Java",
    code: `import javax.swing.*;

public class MainFrame {
    public static void main(String[] args) {
        JFrame frame = new JFrame("My First GUI");
        frame.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        frame.setSize(300, 300);
        JButton button = new JButton("Click Me");
        frame.getContentPane().add(button);
        frame.setVisible(true);
    }
}`,
    description: "A standard entry-level Java Swing tutorial script for creating an interactive main frame window containing a clickable action button.",
    createdAt: "2026-05-23T14:30:00.000Z"
  },
  {
    id: "demo-3",
    _id: "demo-3",
    title: "Bubble Sort Algorithm with Step Execution",
    author: "Rahul",
    language: "C",
    code: `#include <stdio.h>

void bubbleSort(int arr[], int n) {
    int i, j, temp;
    for (i = 0; i < n-1; i++) {
        for (j = 0; j < n-i-1; j++) {
            if (arr[j] > arr[j+1]) {
                temp = arr[j];
                arr[j] = arr[j+1];
                arr[j+1] = temp;
            }
        }
    }
}

int main() {
    int arr[] = {64, 34, 25, 12, 22, 11, 90};
    int n = sizeof(arr)/sizeof(arr[0]);
    bubbleSort(arr, n);
    printf("Sorted array: \\n");
    for (int i=0; i < n; i++)
        printf("%d ", arr[i]);
    return 0;
}`,
    description: "Basic bubble sort practical program demonstrating array sorting in C. Time complexity: O(n^2).",
    createdAt: "2026-05-22T09:12:00.000Z"
  }
];

function readLocalDB(): IPost[] {
  try {
    if (!fs.existsSync(LOCAL_DB_DIR)) {
      fs.mkdirSync(LOCAL_DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(LOCAL_DB_PATH)) {
      fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(INITIAL_DEMO_POSTS, null, 2), "utf-8");
      return INITIAL_DEMO_POSTS;
    }
    const raw = fs.readFileSync(LOCAL_DB_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (error) {
    console.error("Failed to read local DB:", error);
    return INITIAL_DEMO_POSTS;
  }
}

function writeLocalDB(posts: IPost[]): void {
  try {
    if (!fs.existsSync(LOCAL_DB_DIR)) {
      fs.mkdirSync(LOCAL_DB_DIR, { recursive: true });
    }
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(posts, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to write to local DB:", error);
  }
}

// 3. Unified Connection Helper
let isConnecting = false;
export async function connectToDatabase() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    // Gracefully report fallback
    return { isMongo: false, error: "No MONGO_URI provided. Running in file fallback mode." };
  }

  if (mongoose.connection.readyState >= 1) {
    return { isMongo: true };
  }

  if (isConnecting) {
    // wait a short period or let the ongoing connection proceed
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (mongoose.connection.readyState >= 1) {
      return { isMongo: true };
    }
  }

  isConnecting = true;
  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log("Successfully connected to MongoDB.");
    return { isMongo: true };
  } catch (err: any) {
    console.error("MongoDB connection path failed:", err.message);
    return { isMongo: false, error: err.message };
  } finally {
    isConnecting = false;
  }
}

// 4. Unified CRUD Data Access Object
export async function getAllPosts(): Promise<{ posts: IPost[]; isMongo: boolean }> {
  const dbStatus = await connectToDatabase();
  if (dbStatus.isMongo) {
    try {
      const dbPosts = await MongoPost.find().sort({ createdAt: -1 });
      const mapped = dbPosts.map((p) => ({
        _id: p._id.toString(),
        id: p._id.toString(),
        title: p.title,
        author: p.author,
        language: p.language,
        code: p.code,
        description: p.description || "",
        createdAt: p.createdAt.toISOString()
      }));
      return { posts: mapped, isMongo: true };
    } catch (err) {
      console.error("Mongoose search failed, reverting to local fallback:", err);
    }
  }

  // Local fallback
  const posts = readLocalDB();
  // Sort descending by createdAt
  const sorted = [...posts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return { posts: sorted, isMongo: false };
}

export async function getPost(id: string): Promise<{ post: IPost | null; isMongo: boolean }> {
  const dbStatus = await connectToDatabase();
  if (dbStatus.isMongo) {
    try {
      // Handle check for valid hex string if Mongo ID
      if (mongoose.Types.ObjectId.isValid(id)) {
        const p = await MongoPost.findById(id);
        if (p) {
          return {
            post: {
              _id: p._id.toString(),
              id: p._id.toString(),
              title: p.title,
              author: p.author,
              language: p.language,
              code: p.code,
              description: p.description || "",
              createdAt: p.createdAt.toISOString()
            },
            isMongo: true
          };
        }
      }
    } catch (err) {
      console.error("Mongoose findById failed:", err);
    }
  }

  // Local fallback
  const posts = readLocalDB();
  const found = posts.find((p) => p.id === id || p._id === id) || null;
  return { post: found, isMongo: false };
}

export async function insertPost(data: Omit<IPost, "id" | "_id" | "createdAt">): Promise<{ post: IPost; isMongo: boolean }> {
  const dbStatus = await connectToDatabase();
  const createdAtStr = new Date().toISOString();

  if (dbStatus.isMongo) {
    try {
      const p = new MongoPost({
        title: data.title,
        author: data.author,
        language: data.language,
        code: data.code,
        description: data.description || "",
        createdAt: new Date()
      });
      await p.save();
      return {
        post: {
          _id: p._id.toString(),
          id: p._id.toString(),
          title: p.title,
          author: p.author,
          language: p.language,
          code: p.code,
          description: p.description || "",
          createdAt: p.createdAt.toISOString()
        },
        isMongo: true
      };
    } catch (err) {
      console.error("Mongoose save failed, falling back to writing to local JSON:", err);
    }
  }

  // Local file fallback
  const posts = readLocalDB();
  const newId = `post-${Date.now()}`;
  const newPost: IPost = {
    id: newId,
    _id: newId,
    title: data.title,
    author: data.author,
    language: data.language,
    code: data.code,
    description: data.description || "",
    createdAt: createdAtStr
  };
  posts.push(newPost);
  writeLocalDB(posts);
  return { post: newPost, isMongo: false };
}

export async function deletePostById(id: string): Promise<{ success: boolean; isMongo: boolean }> {
  const dbStatus = await connectToDatabase();
  if (dbStatus.isMongo) {
    try {
      if (mongoose.Types.ObjectId.isValid(id)) {
        const deleted = await MongoPost.findByIdAndDelete(id);
        if (deleted) {
          return { success: true, isMongo: true };
        }
      }
    } catch (err) {
      console.error("Mongoose delete failed:", err);
    }
  }

  // Local static file database
  const posts = readLocalDB();
  const index = posts.findIndex((p) => p.id === id || p._id === id);
  if (index !== -1) {
    posts.splice(index, 1);
    writeLocalDB(posts);
    return { success: true, isMongo: false };
  }
  return { success: false, isMongo: false };
}

export async function updatePostById(id: string, data: Partial<IPost>): Promise<{ post: IPost | null; isMongo: boolean }> {
  const dbStatus = await connectToDatabase();
  if (dbStatus.isMongo) {
    try {
      if (mongoose.Types.ObjectId.isValid(id)) {
        const updated = await MongoPost.findByIdAndUpdate(
          id,
          { $set: data },
          { new: true }
        );
        if (updated) {
          return {
            post: {
              _id: updated._id.toString(),
              id: updated._id.toString(),
              title: updated.title,
              author: updated.author,
              language: updated.language,
              code: updated.code,
              description: updated.description || "",
              createdAt: updated.createdAt.toISOString()
            },
            isMongo: true
          };
        }
      }
    } catch (err) {
      console.error("Mongoose update failed:", err);
    }
  }

  // Local static file database
  const posts = readLocalDB();
  const index = posts.findIndex((p) => p.id === id || p._id === id);
  if (index !== -1) {
    const updatedPost = {
      ...posts[index],
      ...data,
      // preserve keys
      id: posts[index].id,
      _id: posts[index]._id,
      createdAt: posts[index].createdAt // Keep original upload time unless specifically requested
    };
    posts[index] = updatedPost;
    writeLocalDB(posts);
    return { post: updatedPost, isMongo: false };
  }
  return { post: null, isMongo: false };
}
