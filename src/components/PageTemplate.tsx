import { ReactNode } from "react";
import { ScrollArea } from "./ui/scroll-area";
import { Button } from "./ui/button";
import { SiteHeader } from "./site-header";

export interface PageAction {
  label: string;
  icon?: ReactNode;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  onClick?: () => void;
  className?: string;
}

export interface BreadcrumbItem {
  title: string;
  href?: string;
}

interface PageTemplateProps {
  title: string;
  description?: string;
  url?: string;
  actions?: PageAction[];
  breadcrumbs?: BreadcrumbItem[];
  children: ReactNode;
  noPadding?: boolean;
}

export function PageTemplate({
  title,
  description,
  url,
  actions = [],
  breadcrumbs,
  children,
  noPadding = false,
}: PageTemplateProps) {
  const defaultBreadcrumbs: BreadcrumbItem[] = [
    { title: "Dashboard", href: "/dashboard" },
    { title },
  ];

  const pageBreadcrumbs = breadcrumbs || defaultBreadcrumbs;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <SiteHeader
        breadcrumbs={pageBreadcrumbs}
      />

      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="flex h-full flex-1 flex-col gap-4 px-4 pt-4">
            <div className="flex items-center justify-between">
                    <h1 className="text-xl font-semibold">{title}</h1>
                    {actions && actions.length > 0 && (
                        <div className="flex items-center gap-2">
                            {actions.map((action, index) => (
                                <Button key={index} variant={action.variant || 'outline'} size="sm" onClick={action.onClick}>
                                    {action.icon}
                                    {action.label}
                                </Button>
                            ))}
                        </div>
                    )}
            </div>
            <div className={noPadding ? "" : "space-y-4"}>
              {children}
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}