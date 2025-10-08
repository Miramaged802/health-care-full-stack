import { useTheme } from "../../contexts/ThemeContext.jsx";
import { Sun, Moon } from "lucide-react";

const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();

  // Get the appropriate icon and label based on current theme
  const getThemeInfo = () => {
    switch (theme) {
      case "light":
        return {
          icon: <Moon className="h-5 w-5" />,
          nextMode: "dark",
          label: "Switch to dark mode",
        };
      case "dark":
        return {
          icon: <Moon className="h-5 w-5" />,
          nextMode: "system",
          label: "Switch to system mode",
        };
      case "system":
        return {
          icon: <Sun className="h-5 w-5" />,
          nextMode: "light",
          label: "Switch to light mode",
        };
      default:
        return {
          icon: <Sun className="h-5 w-5" />,
          nextMode: "light",
          label: "Switch to light mode",
        };
    }
  };

  const themeInfo = getThemeInfo();

  return (
    <button
      onClick={toggleTheme}
      className={`p-2 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary ${
        theme === "light"
          ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:hover:bg-yellow-900/30"
          : theme === "dark"
          ? "bg-gray-800 text-gray-200 hover:bg-gray-700 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
          : "bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/30"
      }`}
      aria-label={themeInfo.label}
      title={`Current: ${theme} mode - Click to switch to ${themeInfo.nextMode} mode`}
    >
      {themeInfo.icon}
    </button>
  );
};

export default ThemeToggle;
