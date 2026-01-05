import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Link } from "react-router-dom"

interface HeaderBreadcrumb {
  title: string
  href?: string
}

interface SiteHeaderProps {
  breadcrumbs?: HeaderBreadcrumb[]
}

export function SiteHeader({ breadcrumbs = [] }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 flex shrink-0 items-center gap-2 border-b bg-background/95 px-4 py-3 backdrop-blur transition-[width,height] ease-linear lg:px-6">
      <div className="flex w-full flex-wrap items-start gap-3 lg:items-center lg:gap-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mx-2 h-4" />
          <div className="space-y-0.5">
            {breadcrumbs.length > 0 && (
              <Breadcrumb>
                <BreadcrumbList>
                  {breadcrumbs.map((item, index) => (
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
        </div>
      </div>
    </header>
  )
}
