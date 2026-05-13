import React, { useEffect, useState } from "react";
import axios from "axios";

function Admin() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalMessages: 0,
    onlineUsers: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get(
          "http://localhost:5000/api/admin/stats"
        );

        setStats(res.data);
      } catch (error) {
        console.log(error);
      }
    };

    fetchStats();
  }, []);

  return (
    <div style={{ padding: "30px" }}>
      <h1>Admin Dashboard 📊</h1>

      <h2>Total Users: {stats.totalUsers}</h2>
      <h2>Total Messages: {stats.totalMessages}</h2>
      <h2>Online Users: {stats.onlineUsers}</h2>
    </div>
  );
}

export default Admin;