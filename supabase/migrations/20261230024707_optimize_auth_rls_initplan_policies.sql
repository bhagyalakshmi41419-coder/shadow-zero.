-- Applied to the production Supabase project on 2026-12-30.
-- Wrap auth.uid() in a scalar SELECT so Postgres can evaluate it once per
-- statement instead of once per candidate row. Access rules are unchanged.

ALTER POLICY "Users can manage own conversations"
ON public.conversations
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);

ALTER POLICY "Users can manage own messages"
ON public.messages
USING (
  EXISTS (
    SELECT 1
    FROM public.conversations
    WHERE conversations.id = messages.conversation_id
      AND conversations.user_id = (SELECT auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.conversations
    WHERE conversations.id = messages.conversation_id
      AND conversations.user_id = (SELECT auth.uid())
  )
);

ALTER POLICY "Users can update own profile"
ON public.profiles
USING ((SELECT auth.uid()) = id);

ALTER POLICY "Users can view own profile"
ON public.profiles
USING ((SELECT auth.uid()) = id);
