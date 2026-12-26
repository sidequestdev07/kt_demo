import { load } from "cheerio";

const BOOKS_URL = "https://books.toscrape.com/";

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request) {
  try {
    const response = await fetch(BOOKS_URL, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`Upstream request failed with status ${response.status}`);
    }

    const html = await response.text();
    const $ = load(html);
    const books = [];

    $("article.product_pod").each((_, element) => {
      const card = $(element);
      const title = card.find("h3 a").attr("title")?.trim() ?? "";
      const price = card.find(".price_color").text().trim();

      if (title || price) {
        books.push({ title, price });
      }
    });

    if (books.length === 0) {
      throw new Error("No books found in upstream HTML");
    }

    return jsonResponse(books, 200);
  } catch (error) {
    console.error("Failed to fetch books:", error);
    const reason =
      error?.cause?.code || error?.message || "Unknown error";

    return jsonResponse(
      {
        error: "Failed to fetch books from books.toscrape.com.",
        detail: reason,
      },
      502
    );
  }
}
