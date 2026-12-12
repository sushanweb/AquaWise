import type { Metadata } from "next";
import "@/frontend/styles/globals.css";

export const metadata: Metadata = {
  title: "AquaWise — Intelligent Water Conservation Assistant",
  description:
    "AI-powered water conservation assistant for households and institutions. Calculate water footprints against CPHEEO 135 LPCD norms, estimate rooftop rainwater harvesting potential, and evaluate fixture retrofit ROI.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-full bg-[#F4F8F9] text-slate-900 flex flex-col selection:bg-[#00B4D8]/20 selection:text-[#0B3C49]"
      >
        {children}
      </body>
    </html>
  );
}
