-- Create pastes table for storing text pastes
CREATE TABLE public.pastes (
    id TEXT PRIMARY KEY DEFAULT encode(gen_random_bytes(6), 'hex'),
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    expires_at TIMESTAMP WITH TIME ZONE,
    max_views INTEGER,
    view_count INTEGER NOT NULL DEFAULT 0
);

-- Enable RLS (but allow public access since this is a public paste service)
ALTER TABLE public.pastes ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read pastes
CREATE POLICY "Anyone can view pastes" 
ON public.pastes 
FOR SELECT 
USING (true);

-- Allow anyone to create pastes
CREATE POLICY "Anyone can create pastes" 
ON public.pastes 
FOR INSERT 
WITH CHECK (true);

-- Allow anyone to update pastes (for incrementing view count)
CREATE POLICY "Anyone can update pastes" 
ON public.pastes 
FOR UPDATE 
USING (true);

-- Create index for faster expiry lookups
CREATE INDEX idx_pastes_expires_at ON public.pastes(expires_at);
CREATE INDEX idx_pastes_created_at ON public.pastes(created_at);