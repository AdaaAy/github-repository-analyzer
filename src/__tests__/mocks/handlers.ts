import { http, HttpResponse } from "msw";
import {
  mockGitHubRepoResponse,
  mockGitHubTreeResponse,
  mockGitHubFileResponse,
  mockAnalysisText,
} from "./fixtures";

// ─── GitHub API Handlers ──────────────────────────────────────────────────────

const githubHandlers = [
  // GET /repos/:owner/:repo — repo metadata
  http.get("https://api.github.com/repos/:owner/:repo", ({ params }) => {
    const { owner, repo } = params as { owner: string; repo: string };

    if (repo === "not-found") {
      return HttpResponse.json({ message: "Not Found" }, { status: 404 });
    }

    if (repo === "rate-limited") {
      return HttpResponse.json(
        { message: "API rate limit exceeded" },
        { status: 403 }
      );
    }

    return HttpResponse.json({
      ...mockGitHubRepoResponse,
      name: repo,
      full_name: `${owner}/${repo}`,
    });
  }),

  // GET /repos/:owner/:repo/git/trees/:sha — file tree
  http.get(
    "https://api.github.com/repos/:owner/:repo/git/trees/:sha",
    ({ params }) => {
      const { repo } = params as { owner: string; repo: string; sha: string };

      if (repo === "not-found") {
        return HttpResponse.json({ message: "Not Found" }, { status: 404 });
      }

      if (repo === "rate-limited") {
        return HttpResponse.json(
          { message: "API rate limit exceeded" },
          { status: 403 }
        );
      }

      return HttpResponse.json(mockGitHubTreeResponse);
    }
  ),

  // GET /repos/:owner/:repo/contents/:path — file content
  http.get(
    "https://api.github.com/repos/:owner/:repo/contents/:path",
    ({ params }) => {
      const { path } = params as { path: string | string[] };
      const filePath = Array.isArray(path) ? path.join("/") : path;

      if (filePath === "README.md") {
        return HttpResponse.json(
          mockGitHubFileResponse("# Hello World\nThis is a test repository.")
        );
      }

      if (filePath === "package.json") {
        return HttpResponse.json(
          mockGitHubFileResponse(
            JSON.stringify({ name: "hello-world", version: "1.0.0" }, null, 2)
          )
        );
      }

      return HttpResponse.json(
        mockGitHubFileResponse(`// ${filePath} content`)
      );
    }
  ),
];

// ─── OpenAI API Handlers ──────────────────────────────────────────────────────

const openaiHandlers = [
  // POST /v1/chat/completions — analysis
  http.post("https://api.openai.com/v1/chat/completions", () => {
    return HttpResponse.json({
      id: "chatcmpl-test123",
      object: "chat.completion",
      created: 1700000000,
      model: "gpt-4o-mini",
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: mockAnalysisText,
          },
          finish_reason: "stop",
        },
      ],
      usage: {
        prompt_tokens: 500,
        completion_tokens: 200,
        total_tokens: 700,
      },
    });
  }),

  // Also handle custom base URLs (OpenRouter etc.)
  http.post("*/v1/chat/completions", () => {
    return HttpResponse.json({
      id: "chatcmpl-test456",
      object: "chat.completion",
      created: 1700000000,
      model: "gpt-4o-mini",
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: mockAnalysisText,
          },
          finish_reason: "stop",
        },
      ],
      usage: {
        prompt_tokens: 500,
        completion_tokens: 200,
        total_tokens: 700,
      },
    });
  }),
];

export const handlers = [...githubHandlers, ...openaiHandlers];

// ─── Error-Specific Handlers ──────────────────────────────────────────────────

export const rateLimitHandler = http.post(
  "https://api.openai.com/v1/chat/completions",
  () => {
    return HttpResponse.json(
      {
        error: {
          message: "Rate limit exceeded",
          type: "requests",
          code: "rate_limit_exceeded",
        },
      },
      { status: 429 }
    );
  }
);

export const unauthorizedHandler = http.post(
  "https://api.openai.com/v1/chat/completions",
  () => {
    return HttpResponse.json(
      {
        error: {
          message: "Incorrect API key provided",
          type: "invalid_request_error",
          code: "invalid_api_key",
        },
      },
      { status: 401 }
    );
  }
);

export const emptyResponseHandler = http.post(
  "https://api.openai.com/v1/chat/completions",
  () => {
    return HttpResponse.json({
      id: "chatcmpl-empty",
      object: "chat.completion",
      created: 1700000000,
      model: "gpt-4o-mini",
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: null,
          },
          finish_reason: "stop",
        },
      ],
    });
  }
);
