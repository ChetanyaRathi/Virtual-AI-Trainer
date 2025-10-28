// src/theme.js
import { extendTheme } from '@chakra-ui/react';

// Define theme configuration
const config = {
  initialColorMode: 'dark', // Set the initial theme ('dark' or 'light')
  useSystemColorMode: false, // Don't automatically use the OS theme preference
};

// Extend the base theme with our configuration
const theme = extendTheme({ config });

export default theme;