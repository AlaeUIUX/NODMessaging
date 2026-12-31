"use client";

import ErrorPage from "./error";

/** The last resort: even the page around the app failed, so this one brings its own. */
export default function GlobalError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <title>Something went wrong · nod</title>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
