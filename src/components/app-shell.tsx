import { Separator } from "@/components/ui/separator";
import { company } from "@/config/company";

import { DemoBanner } from "./demo-banner";
import { SidebarNav } from "./sidebar-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1">
      <aside className="hidden w-60 shrink-0 border-r p-4 md:block">
        <p className="px-3 pb-3 text-sm font-semibold">{company.name}</p>
        <Separator className="mb-3" />
        <SidebarNav className="flex-col" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b px-4 py-3 md:hidden">
          <p className="pb-2 text-sm font-semibold">{company.name}</p>
          <SidebarNav className="flex-row overflow-x-auto" />
        </header>
        <DemoBanner />
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
