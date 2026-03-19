"use client";

import dynamic from "next/dynamic";

const SurfaceBudget = dynamic(() => import("../components/SurfaceBudget"), {
  ssr: false,
});

export default function Home() {
  return <SurfaceBudget />;
}
