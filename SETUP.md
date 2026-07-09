# Landing Page Project Setup

## Stack
- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS + Ant Design (antd)
- **Components**: Ant Design UI Library + Icons

## Project Structure

```
src/
├── components/          # Reusable landing page sections
│   ├── Header.tsx      # Navigation header
│   ├── Hero.tsx        # Hero section with CTA
│   ├── Features.tsx    # Features showcase grid
│   ├── CTA.tsx         # Call-to-action section
│   ├── Footer.tsx      # Footer with links
│   └── index.ts        # Component exports
├── App.tsx             # Main app component
├── App.css             # Custom styles
├── index.css           # Global styles + Tailwind directives
└── main.tsx            # React entry point
```

## Getting Started

### 1. Install Dependencies
```bash
npm install --legacy-peer-deps
```

### 2. Run Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:5173`

### 3. Build for Production
```bash
npm run build
```

### 4. Preview Production Build
```bash
npm run preview
```

## Features Included

✅ **Responsive Header** - Mobile-friendly navigation
✅ **Hero Section** - Large headline with CTA buttons
✅ **Features Grid** - 4-column feature showcase
✅ **CTA Section** - Call-to-action with gradient background
✅ **Footer** - Links + social media icons
✅ **Tailwind CSS** - Utility-first CSS framework
✅ **Ant Design** - Professional UI components
✅ **Mobile Responsive** - Works on all screen sizes

## Customization

### Update Brand Colors
Edit `src/App.css` or use Tailwind classes in components:
```tsx
<Button type="primary">  {/* Uses blue-600 */}
```

### Update Content
Edit each component in `src/components/` to customize:
- Logo and brand name in Header
- Headlines and descriptions
- Feature list items
- Footer links

### Add More Sections
Create new component files in `src/components/` and import in App.tsx

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build production bundle
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint checks

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

Free to use and modify
