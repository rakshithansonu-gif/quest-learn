import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import * as jwt from "jsonwebtoken";

type TavilyResult = {
  title?: string;
  url?: string;
  content?: string;
  raw_content?: string;
  score?: number;
};
type CertificateStatus =
  | "FREE_CERTIFICATE"
  | "PAID_CERTIFICATE"
  | "NO_CERTIFICATE"
  | "NOT_VERIFIED";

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
  async function extractCoursePage(
  url: string,
  apiKey: string
): Promise<string> {
  try {
    const response = await fetch(
      "https://api.tavily.com/extract",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          urls: [url],
          extract_depth: "advanced",
          format: "markdown",
        }),
      }
    );

    if (!response.ok) {
      console.error("Course extraction failed:", response.status);
      return "";
    }

    const data = await response.json();

    return data.results?.[0]?.raw_content || "";
  } catch (error) {
    console.error("Course extraction error:", error);
    return "";
  }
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

    // 3. Check Tavily API key
    const apiKey = process.env.TAVILY_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { message: "Tavily API key is missing." },
        { status: 500 }
      );
    }

    // 4. Search specifically for structured courses
    const searchQuery = `
      Find actual online learning courses for ${query.trim()}.

      Search for individual course pages, not articles or rankings.

      Prioritize:
      1. Free university courses.
      2. Free courses with genuinely free certificates.
      3. Official educational platforms.
      4. Structured courses with lessons and exercises.
      5. Courses suitable for different skill levels.

      Search platforms such as Harvard CS50, MIT OpenCourseWare,
      freeCodeCamp, Kaggle Learn, Helsinki University,
      Khan Academy, Microsoft Learn and Google Skills.

      For every result provide:
      - Exact course title.
      - Official course page URL.
      - Course provider.
      - Course description.
      - Whether course access is free.
      - Whether its certificate is free or paid.

      Exclude blogs, news articles, course rankings,
      advertisements and comparison pages.

      Never invent certificate information.
    `.replace(/\s+/g, " ").trim();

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
          include_raw_content: true,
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
        const provider = url.hostname
          .replace(/^www\./, "");
      const extractedContent = await extractCoursePage(
  result.url!,
  apiKey
);

const pageContent = extractedContent || result.content || "";

const certificateStatus =
  detectCertificateStatus(pageContent);

        console.log("Course:", result.title);
        console.log("Extracted content length:", pageContent.length);
        console.log("Certificate status:", certificateStatus);

        return {
          id: String(index + 1),
          title: result.title || "Learning Course",
          url: result.url!,
          description:
            result.content || "Explore this learning course.",
          provider,
          type: "Course",
         certificateStatus,

certificateInfo:
  certificateStatus === "FREE_CERTIFICATE"
    ? "The page mentions a free certificate. Please confirm the conditions with the provider."
    : certificateStatus === "PAID_CERTIFICATE"
    ? "The page mentions a paid certificate. Check the provider for the exact fee."
    : certificateStatus === "NO_CERTIFICATE"
    ? "The page indicates that a certificate is not available."
    : "Certificate availability and cost have not yet been verified.",
        };
      }));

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

    return NextResponse.json(
      {
        message:
          "Something went wrong while searching for courses.",
      },
      { status: 500 }
    );
  }
}