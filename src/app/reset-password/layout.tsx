import { ThemeProvider } from "@/components/ThemeProvider";

// This layout does NOT include the AuthProvider, so no automatic redirects happen
export default function ResetPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      {children}
    </ThemeProvider>
  );
}

