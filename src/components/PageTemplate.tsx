import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Separator } from "./ui/separator";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "./ui/breadcrumb";
import { ScrollArea } from "./ui/scroll-area";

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
    <div className="flex flex-1 flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b bg-background px-6 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {pageBreadcrumbs.length > 0 && (
              <Breadcrumb>
                <BreadcrumbList>
                  {pageBreadcrumbs.map((item, index) => (
                    <div key={index} className="flex items-center">
                      {index > 0 && <BreadcrumbSeparator />}
                      <BreadcrumbItem>
                        {item.href ? (
                          <BreadcrumbLink asChild>
                            <Link to={item.href}>{item.title}</Link>
                          </BreadcrumbLink>
                        ) : (
                          <BreadcrumbPage>{item.title}</BreadcrumbPage>
                        )}
                      </BreadcrumbItem>
                    </div>
                  ))}
                </BreadcrumbList>
              </Breadcrumb>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold capitalize text-foreground">{title}</h1>
            {description && (
              <p className="text-muted-foreground">{description}</p>
            )}
          </div>
        </div>
        {actions.length > 0 && (
          <div className="flex items-center gap-2">
            {actions.map((action, index) => (
              <Button
                key={index}
                variant={action.variant || "default"}
                onClick={action.onClick}
                className={`text-foreground ${action.className || ""}`}
              >
                {action.icon && <span className="mr-2 text-foreground">{action.icon}</span>}
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className={noPadding ? "" : "space-y-4 p-6"}>
          {children}
        </div>
      </ScrollArea>
    </div>
  );
}