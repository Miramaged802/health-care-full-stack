import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import RoomForm from "../../../../components/forms/admin/RoomForm.jsx";
import {
  Building,
  Plus,
  Edit,
  X,
  Users,
  CreditCard,
  Activity,
} from "lucide-react";

const RoomsManagement = () => {
  const { user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showRoomModal, setShowRoomModal] = useState(false);

  useEffect(() => {
    if (user?.id) {
      loadRooms();
    }
  }, [user]);

  const loadRooms = async () => {
    setLoading(true);
    try {
      const roomsData = await dbService.getRooms();
      setRooms(roomsData || []);
    } catch (error) {
      console.error("Error loading rooms:", error);
      setActionMessage("Error loading rooms. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRoomStatusUpdate = async (roomId, newStatus) => {
    setActionLoading(true);
    setActionMessage("");

    try {
      await dbService.updateRoom(roomId, { status: newStatus });

      // Update local state
      setRooms((prev) =>
        prev.map((room) =>
          room.id === roomId ? { ...room, status: newStatus } : room
        )
      );

      setActionMessage(`Room status updated to ${newStatus}!`);
      setTimeout(() => setActionMessage(""), 3000);
    } catch (error) {
      console.error("Error updating room status:", error);
      setActionMessage("Failed to update room status. Please try again.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteRoom = async (roomId) => {
    if (!confirm("Are you sure you want to delete this room?")) return;

    setActionLoading(true);
    setActionMessage("");

    try {
      await dbService.deleteRoom(roomId);
      setRooms((prev) => prev.filter((room) => room.id !== roomId));
      setActionMessage("Room deleted successfully!");
      setTimeout(() => setActionMessage(""), 3000);
    } catch (error) {
      console.error("Error deleting room:", error);
      setActionMessage("Failed to delete room. Please try again.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Room Management
        </h2>
        <button
          onClick={() => setShowRoomModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Room
        </button>
      </div>

      {actionMessage && (
        <div
          className={`p-4 rounded-lg ${
            actionMessage.includes("Error") || actionMessage.includes("Failed")
              ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800"
              : "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
          }`}
        >
          {actionMessage}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Room {room.room_number}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          room.status === "available"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : room.status === "occupied"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : room.status === "maintenance"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {room.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Building className="h-4 w-4 mr-1" />
                        {room.room_type}
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        Capacity: {room.capacity}
                      </div>
                      <div className="flex items-center">
                        <CreditCard className="h-4 w-4 mr-1" />$
                        {room.daily_rate}/day
                      </div>
                      <div className="flex items-center">
                        <Activity className="h-4 w-4 mr-1" />
                        Floor {room.floor}
                      </div>
                    </div>
                    {room.equipment && room.equipment.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-gray-500 dark:text-gray-500 mb-1">
                          Equipment:
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {room.equipment.map((item, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs rounded"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <select
                      value={room.status}
                      onChange={(e) =>
                        handleRoomStatusUpdate(room.id, e.target.value)
                      }
                      disabled={actionLoading}
                      className="px-3 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="available">Available</option>
                      <option value="occupied">Occupied</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="reserved">Reserved</option>
                    </select>
                    <button
                      onClick={() => {
                        setSelectedRoom(room);
                        setShowRoomModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteRoom(room.id)}
                      disabled={actionLoading}
                      className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {rooms.length === 0 && (
              <div className="text-center py-8">
                <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  No rooms found
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Room Form Modal */}
      {showRoomModal && (
        <RoomForm
          room={selectedRoom}
          onClose={() => {
            setShowRoomModal(false);
            setSelectedRoom(null);
          }}
          onSuccess={() => {
            loadRooms();
            setActionMessage("Room updated successfully!");
            setTimeout(() => setActionMessage(""), 3000);
          }}
        />
      )}
    </div>
  );
};

export default RoomsManagement;
