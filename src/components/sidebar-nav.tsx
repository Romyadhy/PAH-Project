"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Overview" },
  { href: "/leads", label: "Leads" },
  { href: "/properties", label: "Properties" },
  { href: "/tasks", label: "Tasks" },
  { href: "/appointments", label: "Appointments" },
  { href: "/quotations", label: "Quotations" },
  { href: "/automations", label: "Automations" },
  { href: "/execution-logs", label: "Execution Logs" },
  { href: "/settings", label: "Settings" },
];

export function SidebarNav({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav className={cn("flex gap-1", className)}>
      {items.map((item) => {
        const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-md px-3 py-2 text-sm whitespace-nowrap",
              isActive
                ? "bg-secondary font-medium text-secondary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
