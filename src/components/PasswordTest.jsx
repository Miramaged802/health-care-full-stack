import { useState } from "react";
import { dbService } from "../lib/supabase.js";

const PasswordTest = () => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTestPasswordChange = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      console.log("Testing password change...");
      const result = await dbService.updatePassword(
        currentPassword,
        newPassword
      );
      console.log("Test result:", result);

      if (result && result.success) {
        setMessage("✅ Password change test successful!");
        setCurrentPassword("");
        setNewPassword("");
      } else {
        setMessage("❌ Password change test failed");
      }
    } catch (error) {
      console.log("Test error:", error);
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 border border-gray-300 rounded-lg">
      <h3 className="text-lg font-bold mb-4">Password Change Test</h3>

      <form onSubmit={handleTestPasswordChange} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Current Password:
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            New Password:
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded disabled:bg-gray-400"
        >
          {loading ? "Testing..." : "Test Password Change"}
        </button>
      </form>

      {message && <div className="mt-4 p-3 rounded bg-gray-100">{message}</div>}
    </div>
  );
};

export default PasswordTest;
