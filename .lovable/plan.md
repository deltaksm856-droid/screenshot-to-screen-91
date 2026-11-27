# VeriBeras — prototype end-to-end

## Goal
Extend the existing VeriBeras app into a testable demonstration from product registration to public QR lookup, preserving its identity, existing pages, stored data, and five established verification indicators. Keep AI and blockchain explicitly simulated unless real integrations already exist; do not invent research findings or claim model/network results.

## Work
1. **Database and access**
   - Extend the current Lovable Cloud schema additively; preserve all current rows and their simulation labels.
   - Add missing product, producer, image, AI-demo, QR and distribution support, and complete verification-rule metadata while retaining existing batch, knowledge, source, verification, result, chain and audit relationships.
   - Add separate protected user-role records and role-scoped access; never grant roles through browser-controlled fields. Use existing profiles/auth patterns.
2. **Connected workflows**
   - Complete registration fields and validation; keep uploads private and user-scoped.
   - Connect dashboard, verification, detail and history to the same saved records; show review, approval and recheck states consistently.
   - Keep AI analysis clearly marked DEMO/SIMULASI without fake confidence scores; keep hash records clearly marked SIMULASI.
   - Add QR generation/download and a public, privacy-limited batch view; add requested reporting and role-management views without replacing the current navigation or visual style.
3. **Verification**
   - Add focused tests for validation and status rules, run existing tests and inspect build/runtime logs.
   - Exercise one authenticated save-and-read workflow, then check the public QR view and mobile layout. Do not report an operation as verified unless the live flow succeeds.

## Technical notes
- Use the existing TanStack Start, React Query, generated Supabase client, and Lovable Cloud migration workflow; no new project or separate backend.
- Public batch details must use a narrow existing or new database function/policy and expose only approved fields; private producer/contact data stays protected.
- Preserve the five existing indicators; add a sixth color/transparency indicator only as an additive item requested by the brief, without replacing or deleting existing indicator rows.
- The first admin account cannot be assigned securely until the user provides its email; role assignment must not be self-service.
