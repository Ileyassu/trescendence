# JSX Runtime Guide

## Overview

The JSX runtime is a custom implementation that allows writing React-like JSX syntax without using React. It transforms JSX expressions into actual DOM elements at build time.

## How It Works

### 1. The Core Runtime (`src/Front-end/src/jsx-runtime.ts`)

The JSX runtime provides a `component()` function that:
- Creates real DOM elements using `document.createElement()`
- Sets attributes and properties
- Handles event listeners
- Appends children recursively
- Returns `HTMLElement` instances

```typescript
function component(
  tag: string | Function,
  props: Record<string, any> | null,
  ...children: any[]
): HTMLElement
```

**Key Features:**
- **Attribute Handling**: Converts `className` → `class`, handles boolean attributes
- **Event Listeners**: Converts `onClick` → `click`, `onChange` → `change`, etc.
- **Children Processing**: Handles text nodes, nested elements, arrays, and fragments
- **Style Objects**: Converts `style={{ color: 'red' }}` → `style="color: red"`

### 2. Vite Integration (`src/Front-end/vite.config.ts`)

Vite automatically injects the JSX runtime into every `.tsx` file:

```typescript
esbuild: {
  jsxInject: `import { jsx } from '@/jsx-runtime'`,
  jsxFactory: "jsx.component",
  jsxFragment: "jsx.fragment",
}
```

**What this does:**
- `jsxInject`: Adds import statement to every `.tsx` file automatically
- `jsxFactory`: Tells Vite to use `jsx.component()` for JSX elements
- `jsxFragment`: Tells Vite to use `jsx.fragment()` for `<>...</>` syntax

## JSX Transformation Process

### Step 1: You Write JSX

```tsx
export function MyComponent() {
  return (
    <div class="container">
      <h1>Hello World</h1>
      <button onClick={() => console.log('clicked')}>
        Click Me
      </button>
    </div>
  );
}
```

### Step 2: Vite Transforms It

```typescript
import { jsx } from '@/jsx-runtime';

export function MyComponent() {
  return jsx.component("div", { class: "container" },
    jsx.component("h1", {}, "Hello World"),
    jsx.component("button", { 
      onClick: () => console.log('clicked') 
    }, "Click Me")
  );
}
```

### Step 3: Runtime Creates DOM

```javascript
const div = document.createElement('div');
div.className = 'container';

const h1 = document.createElement('h1');
h1.textContent = 'Hello World';

const button = document.createElement('button');
button.textContent = 'Click Me';
button.addEventListener('click', () => console.log('clicked'));

div.appendChild(h1);
div.appendChild(button);

return div;
```

## Usage Examples

### Basic Element

```tsx
<div class="box">Content</div>
```

Becomes:
```typescript
jsx.component("div", { class: "box" }, "Content")
```

### With Event Handlers

```tsx
<button onClick={handleClick} onMouseOver={handleHover}>
  Click Me
</button>
```

Becomes:
```typescript
jsx.component("button", { 
  onClick: handleClick, 
  onMouseOver: handleHover 
}, "Click Me")
```

### Nested Components

```tsx
<div class="parent">
  <Header />
  <main>
    <p>Content</p>
  </main>
</div>
```

Becomes:
```typescript
jsx.component("div", { class: "parent" },
  jsx.component(Header, {}),
  jsx.component("main", {},
    jsx.component("p", {}, "Content")
  )
)
```

### Conditional Rendering

```tsx
<div>
  {isLoggedIn ? <Dashboard /> : <LoginPage />}
</div>
```

Becomes:
```typescript
jsx.component("div", {},
  isLoggedIn ? jsx.component(Dashboard, {}) : jsx.component(LoginPage, {})
)
```

### Lists and Arrays

```tsx
<ul>
  {items.map(item => (
    <li key={item.id}>{item.name}</li>
  ))}
</ul>
```

Becomes:
```typescript
jsx.component("ul", {},
  items.map(item => 
    jsx.component("li", { key: item.id }, item.name)
  )
)
```

### Fragments

```tsx
<>
  <Header />
  <Content />
  <Footer />
</>
```

Becomes:
```typescript
jsx.fragment({},
  jsx.component(Header, {}),
  jsx.component(Content, {}),
  jsx.component(Footer, {})
)
```

## Where It's Used

The JSX runtime is automatically used in **every `.tsx` file** in the project:

### Pages
- `src/Front-end/src/pages/HomePage.tsx`
- `src/Front-end/src/pages/Dashboard.tsx`
- `src/Front-end/src/pages/Chat.tsx`
- `src/Front-end/src/pages/Profile.tsx`
- `src/Front-end/src/pages/PongGame.tsx`
- `src/Front-end/src/pages/Tournaments.tsx`
- `src/Front-end/src/pages/Leaderboard.tsx`
- And all other page components

### Components
- `src/Front-end/src/components/Header.tsx`
- `src/Front-end/src/components/footer.tsx`
- `src/Front-end/src/components/WaitingQueue.tsx`
- `src/Front-end/src/components/TournamentMatchModal.tsx`
- `src/Front-end/src/components/afterLogin/*`
- And all other component files

## Attribute Conversion

### Standard Attributes
```tsx
<div class="container" id="main" title="Title">
```
→ Sets: `className`, `id`, `title`

### Boolean Attributes
```tsx
<button disabled>Click</button>
<input checked />
```
→ Sets: `disabled`, `checked`

### Event Handlers
```tsx
<button onClick={fn}>
<input onChange={fn} onInput={fn}>
<div onMouseEnter={fn} onMouseLeave={fn}>
```
→ Adds event listeners: `click`, `change`, `input`, `mouseenter`, `mouseleave`

### Style Objects
```tsx
<div style={{ color: 'red', fontSize: '16px' }}>
```
→ `style="color: red; font-size: 16px"`

### Data Attributes
```tsx
<div data-id="123" data-name="test">
```
→ Sets: `dataset.id`, `dataset.name`

## Component Functions

Component functions return `HTMLElement`:

```tsx
export function MyComponent() {
  const element = (
    <div class="my-component">
      <h1>Title</h1>
    </div>
  ) as HTMLElement;
  
  return element;
}
```

## Integration with Router

The router expects components to return `HTMLElement`:

```typescript
router.addRoute('/', HomePage);
router.addRoute('/dashboard', Dashboard);
```

Each route component is a function that returns JSX, which becomes `HTMLElement`.

## No Manual Import Needed

You **never** need to import the JSX runtime manually:

```tsx
export function MyComponent() {
  return <div>Content</div>;
}
```

Vite automatically injects the import at build time.

## Differences from React

1. **No Virtual DOM**: Creates real DOM elements directly
2. **No State Management**: No `useState`, `useEffect`, etc.
3. **No Re-rendering**: Elements are created once
4. **No Props Validation**: No PropTypes or TypeScript prop validation
5. **Direct DOM Access**: Returns actual `HTMLElement` instances

## Benefits

- **Lightweight**: No React dependency (~40KB saved)
- **Fast**: Direct DOM manipulation, no virtual DOM overhead
- **Simple**: Easy to understand and debug
- **Familiar Syntax**: Use JSX you already know
- **Full Control**: Direct access to DOM elements

## Debugging

To see the transformed code:

1. Build the project: `npm run build`
2. Check `dist/assets/*.js` files
3. Or use browser DevTools to inspect elements

## Best Practices

1. **Return as HTMLElement**:
   ```tsx
   return (<div>Content</div>) as HTMLElement;
   ```

2. **Event Handlers**:
   ```tsx
   <button onClick={() => console.log('clicked')}>
   ```

3. **Conditional Classes**:
   ```tsx
   <div class={`base ${active ? 'active' : ''}`}>
   ```

4. **Lists with Keys**:
   ```tsx
   {items.map(item => <li key={item.id}>{item.name}</li>)}
   ```

## Performance Considerations

- Elements are created once, not re-rendered
- Use event delegation for dynamic lists
- Cache DOM references when needed
- Use `DocumentFragment` for batch inserts

## Summary

The JSX runtime allows you to:
- Write JSX syntax in `.tsx` files
- Get real DOM elements automatically
- Use familiar React-like syntax
- Build UI without React dependency
- Keep your bundle size small

It's automatically integrated via Vite and requires no manual setup in your components.
