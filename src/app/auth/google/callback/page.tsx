"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";

function GoogleCallbackInner() {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const token = params.get("token");
    const id = params.get("id");
    const email = params.get("email");
    const name = params.get("name");
    const avatar = params.get("avatar");

    if (!token || !email) {
      router.push("/login?error=OAuthFailed");
      return;
    }

    signIn("credentials", {
      type: "google-callback",
      accessToken: token,
      id: id ?? "",
      email,
      name: name ?? "",
      avatar: avatar ?? "",
      redirect: false,
    }).then((result) => {
      if (result?.ok) {
        router.push("/dashboard");
      } else {
        router.push("/login?error=OAuthFailed");
      }
    });
  }, [params, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-gray-500 font-medium">Completing Google sign-in…</p>
      </div>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <GoogleCallbackInner />
    </Suspense>
  );
}
