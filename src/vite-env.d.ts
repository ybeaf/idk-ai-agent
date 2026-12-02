/// <reference types="vite/client" />
/// <reference types="svelte" />

declare module '*.svelte' {
  import type { SvelteComponent } from 'svelte';
  export default SvelteComponent;
}