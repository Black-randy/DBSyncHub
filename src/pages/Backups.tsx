import { useEffect, useState } from "react";
import { PageTemplate, PageAction } from "../components/PageTemplate";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { ScrollArea } from "../components/ui/scroll-area";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { listDumps, openDumpsFolder } from "../api/commands";
import { toast } from "sonner";
import { Database, FileText, Calendar, CheckCircle, FolderOpen } from "lucide-react";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../components/ui/empty";

interface BackupFile {
  name: string;
  dbName: string;
  timestamp: number;
  isIncremental: boolean;
  date: string;
}

export default function BackupsPage() {
  const [backups, setBackups] = useState<BackupFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const totalPages = Math.ceil(backups.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const currentBackups = backups.slice(startIndex, endIndex);

  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    try {
      const files = await listDumps();
      const parsed = files.map(parseBackupFile).sort((a, b) => b.timestamp - a.timestamp);
      setBackups(parsed);
    } catch (err) {
      toast.error("Failed to load backups: " + String(err));
    } finally {
      setLoading(false);
    }
  };

  const parseBackupFile = (filename: string): BackupFile => {
    // Format: dbname_timestamp[_full|_diff|_incremental].sql or .bak
    const parts = filename.replace(/\.(sql|bak)$/, '').split('_');
    const isIncremental = parts.includes('diff') || parts.includes('incremental');
    const cleanParts = parts.filter(p => p !== 'diff' && p !== 'incremental');
    const dbName = cleanParts.slice(0, -1).join('_');
    const timestamp = parseInt(cleanParts[cleanParts.length - 1]);
    const date = new Date(timestamp * 1000).toLocaleString();
    return {
      name: filename,
      dbName,
      timestamp,
      isIncremental,
      date,
    };
  };

  const pageActions: PageAction[] = [
    {
      label: "Refresh",
      icon: <CheckCircle className="h-4 w-4" />,
      variant: "outline",
      onClick: loadBackups,
    },
    {
      label: "Open Folder",
      icon: <FolderOpen className="h-4 w-4" />,
      variant: "outline",
      onClick: () => openDumpsFolder().catch(err => toast.error("Failed to open folder: " + String(err))),
    },
  ];

  return (
    <PageTemplate
      title="Backups"
      description="View and manage your database backup history"
      url="/backups"
      breadcrumbs={[
        { title: "Dashboard", href: "/dashboard" },
        { title: "Backups" },
      ]}
      actions={pageActions}
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Backup History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p>Loading backups...</p>
            ) : backups.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Database className="h-12 w-12 text-muted-foreground" />
                  </EmptyMedia>
                  <EmptyTitle>No backups found</EmptyTitle>
                  <EmptyDescription>
                    Your backup history will appear here once you create your first backup.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium">Show</span>
                    <Select value={pageSize.toString()} onValueChange={(value) => {
                      setPageSize(parseInt(value));
                      setCurrentPage(1);
                    }}>
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="25">25</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="text-sm font-medium">entries</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Showing {startIndex + 1} to {Math.min(endIndex, backups.length)} of {backups.length} entries
                  </div>
                </div>
                  <Table>
                    <TableCaption>Your recent database backups.</TableCaption>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Database</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            Date
                          </div>
                        </TableHead>
                        <TableHead>File</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                        
                      {currentBackups.map((backup) => (
                        <TableRow key={backup.name}>
                          <TableCell className="font-medium">{backup.dbName}</TableCell>
                          <TableCell>
                            {backup.isIncremental ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-orange-100 text-orange-800">
                                <FileText className="h-3 w-3" />
                                Differential
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                                <Database className="h-3 w-3" />
                                Full
                              </span>
                            )}
                          </TableCell>
                          <TableCell>{backup.date}</TableCell>
                          <TableCell className="font-mono text-sm">{backup.name}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                            className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                          />
                        </PaginationItem>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                          <PaginationItem key={page}>
                            <PaginationLink
                              onClick={() => setCurrentPage(page)}
                              isActive={currentPage === page}
                              className="cursor-pointer"
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        ))}
                        <PaginationItem>
                          <PaginationNext
                            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                            className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </PageTemplate>
  );
}