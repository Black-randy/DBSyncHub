import { useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { ScrollArea } from "../components/ui/scroll-area";
import { CodeBlock, CodeBlockBody, CodeBlockContent, CodeBlockItem } from "../components/ui/shadcn-io/code-block";

interface LogsPanelProps {
  logs: string[];
}

export default function LogsPanel({ logs }: LogsPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const data = [{ language: "bash", filename: "", code: logs.join('\n') }];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Status & Logs</CardTitle>
        <CardDescription>
          Current application status and operation logs.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-80">
          <div ref={scrollRef}>
            <CodeBlock data={data} defaultValue="bash">
              <CodeBlockBody>
                {(item) => (
                  <CodeBlockItem key={item.language} value={item.language} className="break-words">
                    <CodeBlockContent language={item.language}>
                      {item.code}
                    </CodeBlockContent>
                  </CodeBlockItem>
                )}
              </CodeBlockBody>
            </CodeBlock>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}