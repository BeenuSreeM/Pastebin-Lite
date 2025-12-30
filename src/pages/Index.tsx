import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Copy, Clock, Eye, FileText, Sparkles, Terminal, Zap, Check, ExternalLink } from "lucide-react";

const Index = () => {
  const [content, setContent] = useState("");
  const [ttlSeconds, setTtlSeconds] = useState("");
  const [maxViews, setMaxViews] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pasteUrl, setPasteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [charCount, setCharCount] = useState(0);
  const { toast } = useToast();

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    setCharCount(e.target.value.length);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!content.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Content is required"
      });
      return;
    }

    setIsLoading(true);
    setPasteUrl(null);

    try {
      const body: { content: string; ttl_seconds?: number; max_views?: number } = {
        content: content.trim()
      };

      if (ttlSeconds) {
        const ttl = parseInt(ttlSeconds, 10);
        if (isNaN(ttl) || ttl < 1) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "TTL must be a positive integer"
          });
          setIsLoading(false);
          return;
        }
        body.ttl_seconds = ttl;
      }

      if (maxViews) {
        const views = parseInt(maxViews, 10);
        if (isNaN(views) || views < 1) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Max views must be a positive integer"
          });
          setIsLoading(false);
          return;
        }
        body.max_views = views;
      }

      const { data, error } = await supabase.functions.invoke('pastes', {
        method: 'POST',
        body
      });

      if (error) {
        throw error;
      }

      const url = `${window.location.origin}/p/${data.id}`;
      setPasteUrl(url);
      
      toast({
        title: "Paste created!",
        description: "Your paste is ready to share"
      });

    } catch (error: any) {
      console.error('Error creating paste:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to create paste"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (pasteUrl) {
      await navigator.clipboard.writeText(pasteUrl);
      setCopied(true);
      toast({
        title: "Copied!",
        description: "URL copied to clipboard"
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const resetForm = () => {
    setContent("");
    setTtlSeconds("");
    setMaxViews("");
    setPasteUrl(null);
    setCharCount(0);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '3s' }} />
        
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.02]" style={{
          backgroundImage: 'linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)',
          backgroundSize: '50px 50px'
        }} />
        
        <div className="container relative mx-auto px-4 py-16">
          <div className="text-center mb-12 animate-slide-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm mb-6 border border-primary/20 glow-effect">
              <Terminal className="w-4 h-4" />
              <span className="font-mono">$ paste --share</span>
              <span className="typing-cursor" />
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-4 tracking-tight">
              <span className="terminal-glow">Pastebin</span> Lite
            </h1>
            <p className="text-lg text-muted-foreground max-w-md mx-auto">
              Share text snippets instantly with optional expiration and view limits
            </p>
          </div>

          <div className="max-w-2xl mx-auto animate-scale-in" style={{ animationDelay: '0.2s' }}>
            {!pasteUrl ? (
              <Card className="border-border/50 shadow-xl bg-card/80 backdrop-blur-sm glow-effect card-interactive">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FileText className="w-4 h-4 text-primary" />
                    </div>
                    Create New Paste
                  </CardTitle>
                  <CardDescription>
                    Enter your text and optionally set expiration constraints
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="content">Content</Label>
                        <span className="text-xs text-muted-foreground font-mono">
                          {charCount.toLocaleString()} chars
                        </span>
                      </div>
                      <div className="relative group">
                        <Textarea
                          id="content"
                          placeholder="// Paste your code or text here..."
                          value={content}
                          onChange={handleContentChange}
                          className="min-h-[200px] font-mono text-sm bg-muted/50 border-border/50 focus:border-primary/50 transition-all duration-200 resize-none focus:shadow-[0_0_20px_hsl(var(--primary)/0.1)]"
                        />
                        <div className="absolute bottom-2 right-2 opacity-0 group-focus-within:opacity-100 transition-opacity">
                          <Sparkles className="w-4 h-4 text-primary/50" />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2 group">
                        <Label htmlFor="ttl" className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                          Expires after (seconds)
                        </Label>
                        <Input
                          id="ttl"
                          type="number"
                          min="1"
                          placeholder="Optional"
                          value={ttlSeconds}
                          onChange={(e) => setTtlSeconds(e.target.value)}
                          className="bg-muted/50 border-border/50 transition-all duration-200 focus:shadow-[0_0_15px_hsl(var(--primary)/0.1)]"
                        />
                      </div>

                      <div className="space-y-2 group">
                        <Label htmlFor="views" className="flex items-center gap-2">
                          <Eye className="w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                          Max views
                        </Label>
                        <Input
                          id="views"
                          type="number"
                          min="1"
                          placeholder="Optional"
                          value={maxViews}
                          onChange={(e) => setMaxViews(e.target.value)}
                          className="bg-muted/50 border-border/50 transition-all duration-200 focus:shadow-[0_0_15px_hsl(var(--primary)/0.1)]"
                        />
                      </div>
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full group relative overflow-hidden transition-all duration-300 hover:shadow-[0_0_30px_hsl(var(--primary)/0.3)]" 
                      size="lg"
                      disabled={isLoading || !content.trim()}
                    >
                      <span className="relative z-10 flex items-center justify-center gap-2">
                        {isLoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                            Creating...
                          </>
                        ) : (
                          <>
                            <Zap className="w-4 h-4 group-hover:animate-pulse" />
                            Create Paste
                          </>
                        )}
                      </span>
                    </Button>
                  </form>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-primary/30 shadow-xl bg-card/80 backdrop-blur-sm glow-effect animate-scale-in">
                <CardHeader className="text-center pb-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse-glow">
                    <Check className="w-8 h-8 text-primary" />
                  </div>
                  <CardTitle className="text-primary terminal-glow">Paste Created!</CardTitle>
                  <CardDescription>
                    Share this link with anyone you want to see your paste
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={pasteUrl}
                      className="font-mono text-sm bg-muted/50 border-primary/30"
                    />
                    <Button 
                      onClick={copyToClipboard} 
                      variant="outline" 
                      size="icon"
                      className={`transition-all duration-300 ${copied ? 'bg-primary/20 border-primary text-primary' : 'hover:bg-primary/10 hover:border-primary/50'}`}
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>

                  <div className="flex gap-3">
                    <Button 
                      variant="outline" 
                      className="flex-1 group hover:bg-primary/10 hover:border-primary/50 transition-all duration-300"
                      onClick={() => window.open(pasteUrl, '_blank')}
                    >
                      <ExternalLink className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" />
                      View Paste
                    </Button>
                    <Button 
                      className="flex-1 hover:shadow-[0_0_20px_hsl(var(--primary)/0.3)] transition-all duration-300"
                      onClick={resetForm}
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      Create Another
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: FileText, title: "Simple Sharing", desc: "Create and share text snippets with a single click", delay: "0s" },
            { icon: Clock, title: "Time-Based Expiry", desc: "Set pastes to auto-expire after a specific duration", delay: "0.1s" },
            { icon: Eye, title: "View Limits", desc: "Limit how many times a paste can be viewed", delay: "0.2s" }
          ].map(({ icon: Icon, title, desc, delay }) => (
            <div 
              key={title}
              className="text-center p-6 rounded-xl bg-card/50 border border-border/30 card-interactive glow-effect-hover group cursor-default"
              style={{ animationDelay: delay }}
            >
              <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 group-hover:bg-primary/20 transition-all duration-300">
                <Icon className="w-7 h-7 text-primary group-hover:animate-pulse" />
              </div>
              <h3 className="font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">{title}</h3>
              <p className="text-sm text-muted-foreground">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Index;
