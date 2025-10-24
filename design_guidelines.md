# Design Guidelines: Exact Online OGM Mismatch Monitor

## Design Approach

**Selected Approach:** Design System - Material Design Inspired  
**Rationale:** This is a utility-focused financial monitoring tool requiring clear data hierarchy, efficient workflows, and trustworthy presentation. The application handles critical financial data detection, making clarity and usability paramount over aesthetic differentiation.

**Key Design Principles:**
- **Trust & Reliability:** Professional aesthetic reflecting financial accuracy
- **Information Clarity:** Clean hierarchy for complex data comparison
- **Efficiency First:** Minimal clicks to access critical mismatch information
- **Subtle Alerts:** Clear but non-alarming notification patterns

---

## Core Design Elements

### A. Typography

**Font Families:**
- Primary: Inter (Google Fonts) - clean, professional, excellent readability for financial data
- Monospace: JetBrains Mono (Google Fonts) - for OGM codes, amounts, IDs

**Hierarchy:**
- Page Headers: text-2xl font-semibold (32px)
- Section Titles: text-xl font-medium (24px)
- Card Headers: text-lg font-medium (20px)
- Body Text: text-base (16px)
- Labels/Meta: text-sm (14px)
- OGM Codes/Financial Data: font-mono text-sm
- Table Headers: text-xs font-semibold uppercase tracking-wide

**Weights:** Regular (400), Medium (500), Semibold (600)

### B. Layout System

**Spacing Primitives:**
Use Tailwind units: **2, 4, 6, 8, 12, 16**
- Micro spacing (between related items): p-2, gap-2
- Standard spacing (cards, sections): p-4, p-6, gap-4
- Large spacing (page sections): p-8, py-12
- Extra large (major divisions): py-16

**Container Structure:**
- Max width: max-w-7xl for dashboard
- Sidebar (if used): w-64 fixed
- Content area: flex-1 with px-6 lg:px-8
- Cards/Panels: rounded-lg with shadow-sm

**Grid Patterns:**
- Dashboard stats: grid-cols-1 md:grid-cols-2 lg:grid-cols-4
- Mismatch cards: grid-cols-1 lg:grid-cols-2 gap-6
- Table layouts: Full-width responsive tables with horizontal scroll on mobile

### C. Component Library

**Navigation:**
- Horizontal top bar with app logo, division indicator, and admin menu
- Breadcrumb navigation for detail pages
- Tabs for different views (All Mismatches / Resolved / Pending)

**Data Display:**

*Dashboard Stats Cards:*
- Metric cards showing: Total Mismatches, Pending, Resolved, Today's Count
- Large number display with trend indicators
- Compact layout with icon, value, label, and change percentage

*Mismatch Table/List:*
- Alternating row subtle background for readability
- Columns: Invoice Number, Debtor Name, Date, Amount, Expected OGM, Found OGM, Status
- Inline status badges (Pending/Resolved)
- Row hover state with subtle elevation
- Sticky header on scroll
- Sort indicators on column headers

*Mismatch Detail Cards:*
- Two-column comparison layout
- Left: Invoice Information (Number, Debtor, Amount, Date, Expected OGM)
- Right: Payment Information (Transaction ID, Found OGM, Payment Date, Reason)
- Visual diff highlighting between expected vs found OGM
- Monospace font for OGM display
- Clear visual separator between sections

**Forms & Filters:**
- Filter panel: Collapsible sidebar or top bar with date range, debtor search, status dropdown
- Search input with icon prefix
- Date pickers with clear format indication
- Dropdown selects with proper labels
- Clear filters button
- Apply filters action button

**Status Indicators:**
- Badge components for mismatch status
- Different visual treatment for severity levels
- Icon + text combination for clarity

**Actions:**
- Primary button: Export CSV (medium prominence)
- Secondary button: Refresh data
- Tertiary: Filter toggles
- Icon buttons for row actions (view details, mark resolved)

**Notifications:**
- Toast notifications for successful operations
- Alert banner for webhook connection status
- Empty states with helpful messaging when no mismatches exist

### D. Animations

**Minimal & Purposeful:**
- Skeleton loading states for data fetch (pulse animation)
- Smooth height transitions on filter panel collapse (transition-all duration-200)
- Hover elevations on cards (shadow transitions)
- No decorative animations

---

## Page Layouts

**Dashboard (Main View):**
1. Top Stats Bar: 4 metric cards in grid showing key counts
2. Filters Section: Horizontal filter bar with date range, search, status dropdown
3. Main Content: Data table or card grid of mismatches
4. Pagination: Bottom of table if needed

**Mismatch Detail Page:**
1. Breadcrumb navigation
2. Header: Invoice number + status badge
3. Comparison Layout: Side-by-side invoice vs payment info
4. OGM Comparison: Visual highlight of differences
5. Action buttons: Mark as Resolved, Export to CSV
6. Metadata footer: Detected timestamp, transaction details

**OAuth Flow Pages:**
- Clean centered layout
- Exact Online logo/branding acknowledgment
- Progress indicators for multi-step auth
- Clear success/error messaging

**Webhook Status Page (Admin):**
- Connection status indicator
- Last event timestamp
- Subscription details
- Refresh/resubscribe actions

---

## Images

**No Hero Images Required**

This is a utility application - focus on data presentation rather than visual storytelling.

**Optional Visual Elements:**
- Empty state illustration when no mismatches detected (celebratory/checkmark graphic)
- Error state illustration for webhook connection issues
- Exact Online logo in authentication flow
- Small icon system for status indicators and actions

---

## Responsive Behavior

**Mobile (< 768px):**
- Stack dashboard stats vertically
- Convert table to card-based layout
- Hamburger menu for navigation
- Bottom sheet for filters
- Full-width detail comparison (stacked)

**Tablet (768px - 1024px):**
- 2-column stat grid
- Condensed table view
- Side panel filters

**Desktop (> 1024px):**
- Full 4-column dashboard
- Complete table with all columns
- Sidebar or inline filters
- Side-by-side detail comparison

---

## Accessibility

- ARIA labels on all interactive elements
- Keyboard navigation for tables and filters
- Focus visible states on all controls
- Screen reader announcements for data updates
- Sufficient contrast for financial data (WCAG AA minimum)
- Clear error messaging for validation failures
- Semantic HTML structure throughout