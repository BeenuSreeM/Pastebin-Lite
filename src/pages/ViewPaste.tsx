import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy, Clock, Eye, ArrowLeft, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PasteData {
  content: string;
  remaining_views: number | null;
  expires_at: string | null;
}

const ViewPaste = () => {
  const { id } = useParams<{ id: string }>();
  const [paste, setPaste] = useState<PasteData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchPaste = async () => {
      if (!id) {
        setError("Paste not found");
        setIsLoading(false);
        return;
      }

      try {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        const API = `${supabaseUrl}/functions/v1/pastes/${id}`;   // FIXED URL FORMATION

        const response = await fetch(API, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        const data = await response.json();

        if (!response.ok || data.error) {
          setError(data.error || "Paste not found or expired");
          return;
        }

        setPaste(data);
      } catch (err) {
        console.error("Error fetching paste:", err);
        setError("Unable to load paste");
      } finally {
        setIsLoading(false);
      }
    };

    fetchPaste();
  }, [id]);

  const copyToClipboard = async () => {
    if (paste?.content) {
      await navigator.clipboard.writeText(paste.content);
      toast({ title: "Copied", description: "Content copied to clipboard" });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-background">
        <Card className="max-w-md w-full border-destructive/50 bg-card/80 backdrop-blur-sm">
          <CardHeader className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-full bg-destructive/10">
              <AlertCircle className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle className="text-destructive">Paste Unavailable</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-muted-foreground">{error}</p>
            <Button asChild variant="outline">
              <Link to="/">
                <ArrowLeft className="w-4 h-4 mr-2" /> Create New Paste
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between mb-6">
            <Button asChild variant="ghost" size="sm">
              <Link to="/">
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Link>
            </Button>

            <Button variant="outline" size="sm" onClick={copyToClipboard}>
              <Copy className="w-4 h-4 mr-2" /> Copy Content
            </Button>
          </div>

          <div className="flex flex-wrap gap-4 mb-6">
            {paste?.expires_at && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm bg-muted/50 text-muted-foreground">
                <Clock className="w-4 h-4" />
                Expires: {new Date(paste.expires_at).toLocaleString()}
              </div>
            )}
            {paste?.remaining_views !== null && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm bg-muted/50 text-muted-foreground">
                <Eye className="w-4 h-4" />
                {paste.remaining_views} views remaining
              </div>
            )}
          </div>

          <Card className="border-border/50 shadow-xl bg-card/80 backdrop-blur-sm">
            <CardContent className="p-0">
              <pre className="p-6 whitespace-pre-wrap break-words overflow-x-auto font-mono text-sm bg-muted/30 rounded-lg">
                {paste?.content}
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ViewPaste;

