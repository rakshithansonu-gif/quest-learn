import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.TAVILY_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Tavily API key is missing." },
      { status: 500 }
    );
  }

  try {
    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query: "free beginner JavaScript learning course",
        search_depth: "basic",
        max_results: 5,
      }),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Tavily search failed.", status: response.status },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      message: "Tavily connected successfully!",
      results: data.results,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to connect to Tavily." },
      { status: 500 }
    );
  }
}