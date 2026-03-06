# **App Name**: Flag Maestro

## Core Features:

- Environment Configuration: Allow users to view, add, edit, and delete environments (labels, database credentials) via an external REST API.
- Feature Flag Management: Provide an interface to view, add, edit (including bulk editing), and delete feature flags for a selected environment. Automatically update 'last_mod_user' and 'last_mod_date' on flag modifications.
- Dynamic Flag Grouping: Automatically group feature flags in the UI based on their team prefix parsed from the description (e.g., 'account_ClaimsAuthEnabled' groups under 'account'). Groups are expandable/collapsible.
- User Session Identity: Prompt the user for their email address upon initial app load. Store the email in sessionStorage and use it to populate the 'last_mod_user' field for all flag modifications. Allow users to update their email during the session.
- Change Tracking & Review: Track all feature flag modifications (insert, update, delete) along with the affected flag, environment, and the resulting SQL statement in sessionStorage. Display a changelist in a dedicated panel with checkboxes for each operation.
- SQL Script Export: Enable users to select specific tracked changes and export them as a consolidated SQL script, reflecting the correct database operations for the selected feature flags. The generated script should be downloadable.

## Style Guidelines:

- Color scheme: Dark. Embodying professionalism and focus. Primary color: A rich, deep blue-violet (#7E30EA) that projects a technical yet refined aesthetic, ensuring good contrast against dark backgrounds. Background color: A very dark, almost-black tone with a subtle blue-violet tint (#19171C) for a sophisticated backdrop. Accent color: A vibrant sky blue (#75AEF7) to highlight interactive elements and important information, creating visual distinction while harmonizing with the primary hue.
- Headline and body font: 'Inter', a grotesque-style sans-serif for its modern, machined, and neutral look, ensuring high legibility across varied content lengths and a clean data-focused presentation.
- Use a set of modern, minimalist line icons. Icons should clearly represent actions like 'add', 'edit', 'delete', 'export', and concepts such as 'environment' and 'feature flag'. Consistency in style is key to maintaining a clean UI.
- A responsive, multi-panel layout is crucial: a prominent environment selector, a main area for grouped feature flags with expandable sections, and a dedicated side panel for change tracking and SQL export options. Information hierarchy will be maintained through clear visual separation.
- Incorporate subtle, functional animations for improved user experience. These include smooth transitions for expanding/collapsing feature flag groups, feedback for user interactions like button clicks or item selections, and animated progress indicators for API calls.