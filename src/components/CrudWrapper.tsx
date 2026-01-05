import { ReactNode, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Badge } from "./ui/badge";
import { Search, Filter, Plus, Eye, Edit, Trash2 } from "lucide-react";

export interface CrudConfig {
  entity: {
    name: string;
    endpoint: string;
    permissions: {
      create: string;
      view: string;
      update: string;
      delete: string;
    };
  };
  table: {
    columns: Array<{
      key: string;
      label: string;
      sortable?: boolean;
      render?: (value: any, item: any) => ReactNode;
    }>;
    actions?: Array<{
      label: string;
      icon?: ReactNode;
      onClick: (item: any) => void;
      variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
    }>;
  };
  filters?: Array<{
    key: string;
    label: string;
    type: "text" | "select" | "date";
    options?: Array<{ value: string; label: string }>;
  }>;
}

interface CrudWrapperProps {
  config: CrudConfig;
  data: any[];
  loading?: boolean;
  onSearch?: (term: string) => void;
  onFilter?: (filters: Record<string, any>) => void;
  onSort?: (field: string, direction: "asc" | "desc") => void;
  onAction?: (action: string, item: any) => void;
  onAddNew?: () => void;
  searchTerm?: string;
  filters?: Record<string, any>;
  sortField?: string;
  sortDirection?: "asc" | "desc";
  canCreate?: boolean;
}

export function CrudWrapper({
  config,
  data,
  loading = false,
  onSearch,
  onFilter,
  onSort,
  onAction,
  onAddNew,
  searchTerm = "",
  filters = {},
  sortField,
  sortDirection = "asc",
  canCreate = true,
}: CrudWrapperProps) {
  const [showFilters, setShowFilters] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch?.(searchTerm);
  };

  const handleSort = (field: string) => {
    const direction = sortField === field && sortDirection === "asc" ? "desc" : "asc";
    onSort?.(field, direction);
  };

  const defaultActions = [
    {
      label: "View",
      icon: <Eye className="h-4 w-4" />,
      onClick: (item: any) => onAction?.("view", item),
      variant: "outline" as const,
    },
    {
      label: "Edit",
      icon: <Edit className="h-4 w-4" />,
      onClick: (item: any) => onAction?.("edit", item),
      variant: "outline" as const,
    },
    {
      label: "Delete",
      icon: <Trash2 className="h-4 w-4" />,
      onClick: (item: any) => onAction?.("delete", item),
      variant: "destructive" as const,
    },
  ];

  const actions = config.table.actions || defaultActions;

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search & Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex gap-4">
            <div className="flex-1">
              <Input
                placeholder={`Search ${config.entity.name}...`}
                value={searchTerm}
                onChange={(e) => onSearch?.(e.target.value)}
              />
            </div>
            <Button type="submit" variant="outline">
              Search
            </Button>
            {config.filters && config.filters.length > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
                {Object.keys(filters).length > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {Object.keys(filters).length}
                  </Badge>
                )}
              </Button>
            )}
            {canCreate && (
              <Button onClick={onAddNew}>
                <Plus className="h-4 w-4 mr-2" />
                Add New
              </Button>
            )}
          </form>

          {showFilters && config.filters && (
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {config.filters.map((filter) => (
                <div key={filter.key} className="space-y-2">
                  <label className="text-sm font-medium">{filter.label}</label>
                  {filter.type === "text" && (
                    <Input
                      value={filters[filter.key] || ""}
                      onChange={(e) => onFilter?.({ ...filters, [filter.key]: e.target.value })}
                      placeholder={`Filter by ${filter.label.toLowerCase()}`}
                    />
                  )}
                  {filter.type === "select" && (
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      value={filters[filter.key] || ""}
                      onChange={(e) => onFilter?.({ ...filters, [filter.key]: e.target.value })}
                    >
                      <option value="">All</option>
                      {filter.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>{config.entity.name.charAt(0).toUpperCase() + config.entity.name.slice(1)}</CardTitle>
          <CardDescription>
            Manage your {config.entity.name}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                {config.table.columns.map((column) => (
                  <TableHead
                    key={column.key}
                    className={column.sortable ? "cursor-pointer hover:bg-muted/50" : ""}
                    onClick={column.sortable ? () => handleSort(column.key) : undefined}
                  >
                    <div className="flex items-center gap-2">
                      {column.label}
                      {column.sortable && sortField === column.key && (
                        <span className="text-xs">
                          {sortDirection === "asc" ? "↑" : "↓"}
                        </span>
                      )}
                    </div>
                  </TableHead>
                ))}
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={config.table.columns.length + 1} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={config.table.columns.length + 1} className="text-center py-8">
                    No {config.entity.name} found.
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => (
                  <TableRow key={item.id || index}>
                    {config.table.columns.map((column) => (
                      <TableCell key={column.key}>
                        {column.render ? column.render(item[column.key], item) : item[column.key]}
                      </TableCell>
                    ))}
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {actions.map((action, actionIndex) => (
                          <Button
                            key={actionIndex}
                            variant={action.variant}
                            size="sm"
                            onClick={() => action.onClick(item)}
                          >
                            {action.icon}
                          </Button>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}