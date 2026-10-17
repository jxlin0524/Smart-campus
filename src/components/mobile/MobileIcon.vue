<script setup lang="ts">
withDefaults(defineProps<{ name: string; size?: number }>(), { size: 22 })
const paths: Record<string, string> = {
  message: 'M4 4h16v12H9l-5 4V4z M8 8h8 M8 12h5',
  check: 'M7 4H4v16h16V4h-3 M8 2h8v4H8z M8 13l3 3 5-6',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a8 8 0 0 1 16 0v2',
  chart: 'M4 20V4 M4 20h17 M8 16v-5 M13 16V6 M18 16v-8',
  back: 'm14 5-7 7 7 7',
  arrow: 'm9 5 7 7-7 7',
  shield: 'm12 2 8 3v6c0 5-8 10-8 10S4 16 4 11V5l8-3z M8 11l3 3 5-6',
  phone: 'M7 3H4v5c0 7 5 12 12 12h4v-4l-5-2-2 2-5-5 2-2-3-6z',
}
</script>
<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name] || paths.message" />
  </svg>
</template>
