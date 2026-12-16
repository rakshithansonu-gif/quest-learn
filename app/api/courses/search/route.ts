import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import * as jwt from "jsonwebtoken";

type TavilyResult = {
  title?: string;
  url?: string;
  content?: string;
  score?: number;
};
type CertificateStatus =
  | "FREE_CERTIFICATE"
  | "PAID_CERTIFICATE"
  | "NO_CERTIFICATE"
  | "NOT_VERIFIED";

const COURSE_SEARCH_CACHE_TTL_MS = 60 * 60 * 1000;
const courseSearchCache = new Map<
  string,
  { expiresAt: number; payload: unknown }
>();

function detectCertificateStatus(
  content: string
): CertificateStatus {
  const text = content.toLowerCase();

  // Explicit paid certificate information
  const paidCertificate =
    /\b(paid certificate|certificate fee|certificate costs|pay for certificate|purchase a certificate|payment required for certificate|paid certification)\b/i;

  const priceWithCertificate =
    /\b(certificate|certification)\b.{0,100}(?:\$\s?[\d,]+|₹\s?[\d,]+|€\s?[\d,]+|£\s?[\d,]+)/i;

  const certificateWithPrice =
    /(?:\$\s?[\d,]+|₹\s?[\d,]+|€\s?[\d,]+|£\s?[\d,]+).{0,100}\b(certificate|certification)\b/i;

  // Explicit free certificate information
  const freeCertificate =
    /\b(free certificate|certificate is free|free of charge certificate|earn a certificate for free|free verified certification|certifications are completely free|certification is free)\b/i;

  // Explicit absence of certificates
  const noCertificate =
    /\b(no certificate|certificate is not available|does not offer certificates|doesn't offer certificates|certificate is not provided)\b/i;

  // Paid evidence takes priority if the page mentions both free and paid options
  if (
    paidCertificate.test(text) ||
    priceWithCertificate.test(text) ||
    certificateWithPrice.test(text)
  ) {
    return "PAID_CERTIFICATE";
  }

  if (freeCertificate.test(text)) {
    return "FREE_CERTIFICATE";
  }

  if (noCertificate.test(text)) {
    return "NO_CERTIFICATE";
  }

  return "NOT_VERIFIED";
}
const EXCLUDED_KEYWORDS = [
  "best courses",
  "top courses",
  "course ranking",
  "course comparison",
  "blog",
  "news",
  "review",
  "reviews",
  "list of courses",
  "tutorial blog",
];

const TRUSTED_DOMAINS = [
  "harvard.edu",
  "mit.edu",
  "stanford.edu",
  "edx.org",
  "coursera.org",
  "freecodecamp.org",
  "khanacademy.org",
  "udemy.com",
  "udacity.com",
  "futurelearn.com",
  "open.edu",
  "ocw.mit.edu",
  "learn.microsoft.com",
  "developers.google.com",
  "skills.google",
  "kaggle.com",
  "py4e.com",
  "helsinki.fi",
];

async function extractCoursePage(url: string): Promise<string | null> {
  try {
    const parsedUrl = new URL(url);
    const hostname = parsedUrl.hostname.replace(/^www\./, "");
    const isTrusted = TRUSTED_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith("." + domain)
    );

    if (parsedUrl.protocol !== "https:" || !isTrusted) return null;

    const response = await fetch(parsedUrl, {
      headers: { Accept: "text/html" },
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (
      !response.ok ||
      !response.headers.get("content-type")?.includes("text/html")
    ) {
      return null;
    }

    const html = (await response.text()).slice(0, 1_000_000);
    return html
      .replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s+/g, " ")
      .trim();
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    // 1. Authenticate student
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const secret = process.env.JWT_SECRET;

    if (!token || !secret) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    try {
      const decoded = jwt.verify(token, secret);

      if (
        typeof decoded === "string" ||
        typeof decoded.userId !== "string"
      ) {
        return NextResponse.json(
          { message: "Invalid session." },
          { status: 401 }
        );
      }
    } catch {
      return NextResponse.json(
        { message: "Invalid or expired session." },
        { status: 401 }
      );
    }

    // 2. Read search query
    const body = await request.json();
    const { query } = body;

    if (
      typeof query !== "string" ||
      query.trim().length < 2 ||
      query.trim().length > 100
    ) {
      return NextResponse.json(
        { message: "Please enter a valid course or skill name." },
        { status: 400 }
      );
    }

    const normalizedQuery = query.trim().toLowerCase();
    const cached = courseSearchCache.get(normalizedQuery);

    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(cached.payload, {
        headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=3600" },
      });
    }

    if (cached) {
      courseSearchCache.delete(normalizedQuery);
    }

    // 3. Check Tavily API key
    const apiKey = process.env.TAVILY_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { message: "Tavily API key is missing." },
        { status: 500 }
      );
    }

    // 4. Search specifically for structured courses
    const searchQuery = `official online courses to learn ${query.trim()}`;

    const response = await fetch(
      "https://api.tavily.com/search",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          query: searchQuery,
          search_depth: "advanced",
          max_results: 20,
          include_answer: false,
          include_raw_content: false,
        }),
      }
    );

    if (!response.ok) {
      console.error("Tavily search failed:", response.status);

      return NextResponse.json(
        { message: "Course search is temporarily unavailable." },
        { status: 502 }
      );
    }

    // 5. Filter and process results
    const data = await response.json();

    const seenUrls = new Set<string>();

const filteredResults = (data.results || [])
      .filter((result: TavilyResult) => {
        if (!result.title || !result.url) return false;

        const title = result.title.toLowerCase();
        const content = (result.content || "").toLowerCase();

        // Exclude article and ranking pages
        if (
          EXCLUDED_KEYWORDS.some((word) =>
            title.includes(word)
          )
        ) {
          return false;
        }

        try {
          const url = new URL(result.url);

          if (url.protocol !== "https:") return false;

          // Avoid duplicate URLs
          const normalizedUrl = url.origin + url.pathname;

          if (seenUrls.has(normalizedUrl)) return false;

          seenUrls.add(normalizedUrl);

          // Accept trusted education domains
          const hostname = url.hostname.replace(/^www\./, "");

          const isTrusted = TRUSTED_DOMAINS.some(
            (domain) =>
              hostname === domain ||
              hostname.endsWith("." + domain)
          );

          // Require evidence of an actual course
          const courseEvidence =
            /\b(course|learn|learning|curriculum|syllabus|lessons|enroll|module|certification|class)\b/i.test(
              title + " " + content + " " + url.pathname
            );

          return isTrusted && courseEvidence;
        } catch {
          return false;
        }
      })
      .slice(0, 5);

    const enrichedCourses = await Promise.all(
      filteredResults.map(async (result: TavilyResult, index: number) => {
        const url = new URL(result.url!);
        const extractedContent = await extractCoursePage(result.url!);
        const pageContent = extractedContent || result.content || "";
        const certificateStatus = detectCertificateStatus(pageContent);

        console.log("Course:", result.title);
        console.log("Extracted content length:", pageContent.length);
        console.log("Certificate status:", certificateStatus);

        let certificateInfo: string;

        if (certificateStatus === "FREE_CERTIFICATE") {
          certificateInfo =
            "The page mentions a free certificate. Please confirm the conditions with the provider.";
        } else if (certificateStatus === "PAID_CERTIFICATE") {
          certificateInfo =
            "The page mentions a paid certificate. Check the provider for the exact fee.";
        } else if (certificateStatus === "NO_CERTIFICATE") {
          certificateInfo =
            "The page indicates that a certificate is not available.";
        } else {
          certificateInfo =
            "Certificate availability and cost have not yet been verified.";
        }

        return {
          id: String(index + 1),
          title: result.title || "Learning Course",
          url: result.url!,
          description: result.content || "Explore this learning course.",
          provider: url.hostname.replace(/^www\./, ""),
          type: "Course",
          certificateStatus,
          certificateInfo,
        };
      })
    );

    // 6. Return results
    return NextResponse.json({
      message:
        enrichedCourses.length > 0
          ? "Courses discovered successfully!"
          : "No suitable courses found. Try another search.",
      query: query.trim(),
      courses: enrichedCourses,
    });
  } catch (error) {
    console.error("Course search error:", error);

    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json(
        { message: "Course search timed out. Please try again." },
        { status: 504 }
      );
    }

    return NextResponse.json(
      {
        message:
          "Something went wrong while searching for courses.",
      },
      { status: 500 }
    );
  }
}