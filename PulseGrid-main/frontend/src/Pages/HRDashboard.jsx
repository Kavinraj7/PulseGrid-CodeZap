// src/components/HRDashboard.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartTooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import styles from "./HRDashboard.module.css";

// helper to convert Firestore Timestamp or string/Date into JS Date
const toDate = (ts) => {
  if (!ts) return null;
  // Firestore Timestamp has toDate()
  if (typeof ts.toDate === "function") {
    return ts.toDate();
  }
  // if ISO string
  if (typeof ts === "string") {
    // tolerant parsing: remove trailing Z if present for fromiso compatibility, but use Date
    const clean = ts.replace("Z", "");
    const d = new Date(clean);
    if (!isNaN(d.getTime())) return d;
  }
  // if already a Date
  if (ts instanceof Date) return ts;
  return null;
};

// returns month short name as "Jan", "Feb"...
const monthName = (date) =>
  date ? date.toLocaleString(undefined, { month: "short" }) : null;

const HRDashboard = ({ collectionName = "nlp_results" }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState({
    totalResponses: 0,
    totalPositives: 0,
    totalNegatives: 0,
    totalNeutral: 0,
    averageScore: 0, // 0..100
  });
  const [trendData, setTrendData] = useState([]);
  const [recentFeedback, setRecentFeedback] = useState([]);

  useEffect(() => {
    let mounted = true;

    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Trigger backend data fetch when HR dashboard loads
        // Note: This endpoint is on the Flask server running on port 5001
        const triggerResponse = await axios.post("http://localhost:5001/trigger-data-fetch");
        
        if (triggerResponse.data.status === "success" && mounted) {
          const data = triggerResponse.data.data;
          
          // Update states with the fetched data
          setSummary({
            totalResponses: data.totalResponses,
            totalPositives: data.totalPositives,
            totalNegatives: data.totalNegatives,
            totalNeutral: data.totalNeutral,
            averageScore: data.averageScore,
          });
          setTrendData(data.trendData);
          setRecentFeedback(data.recentFeedback);
        } else {
          throw new Error("Failed to fetch dashboard data");
        }
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        // Continue with default data instead of showing error
        if (mounted) {
          setSummary({
            totalResponses: 0,
            totalPositives: 0,
            totalNegatives: 0,
            totalNeutral: 0,
            averageScore: 0,
          });
          setTrendData([]);
          setRecentFeedback([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchDashboardData();

    // Refresh data every 60 seconds
    const interval = setInterval(fetchDashboardData, 60000);
    
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = () => navigate("/");

  // Even if there's an error, we still want to show the dashboard
  if (loading) {
    return (
      <div className={styles.loading}>
        <p>Loading dashboard…</p>
      </div>
    );
  }

  const s = summary;
  const sentimentData = [
    { name: "Negative", value: s.totalNegatives || 0, fill: "#FF6B6B" },
    { name: "Neutral", value: s.totalNeutral || 0, fill: "#ADB5BD" },
    { name: "Positive", value: s.totalPositives || 0, fill: "#51CF66" },
  ];

  const avgScoreNumber = Math.max(0, Math.min(100, Number(s.averageScore || 0)));

  return (
    <div className={styles.dashboard}>
      <nav className={styles.navbar}>
        <div className={styles.navBrand}>PulseGrid</div>
        <button onClick={handleLogout} className={styles.logoutButton}>
          Logout
        </button>
      </nav>

      <main className={styles.dashboardContainer}>
        <h1 className={styles.pageTitle}>HR Dashboard</h1>

        {/* Overall Score */}
        <div className={styles.scoreCard}>
          <h2>Overall Score</h2>
          <div className={styles.scoreValue}>
            {avgScoreNumber.toFixed(2)}
          </div>
          <div className={styles.scoreBarContainer}>
            <div
              className={styles.scoreBar}
              style={{
                width: `${avgScoreNumber}%`,
                background: "linear-gradient(90deg, #FF6B6B, #51CF66)",
              }}
            />
          </div>
          <div className={styles.scoreLabels}>
            <span>0</span>
            <span>50</span>
            <span>100</span>
          </div>
        </div>

        {/* Metrics Row */}
        <div className={styles.metricsRow}>
          <div className={styles.metricCard}>
            <h3>Sentiment Distribution</h3>
            <div className={styles.chartContainer}>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={sentimentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    dataKey="value"
                    nameKey="name"
                    label={(entry) =>
                      entry.value > 0 ? `${entry.name} (${entry.value})` : ""
                    }
                  >
                    {sentimentData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <RechartTooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={styles.metricCard}>
            <h3>Total Responses</h3>
            <div className={styles.metricValue}>{s.totalResponses}</div>
            <div className={styles.metricSubtext}>
              All-time feedback collected
            </div>
          </div>

          <div className={styles.metricCard}>
            <h3>Sentiment Counts</h3>
            <div className={styles.sentimentCounts}>
              <div>
                <span style={{ color: "#FF6B6B" }}>Negative:</span>{" "}
                {s.totalNegatives}
              </div>
              <div>
                <span style={{ color: "#ADB5BD" }}>Neutral:</span>{" "}
                {s.totalNeutral}
              </div>
              <div>
                <span style={{ color: "#51CF66" }}>Positive:</span>{" "}
                {s.totalPositives}
              </div>
            </div>
          </div>
        </div>

        {/* Trend Chart */}
        <div className={styles.trendSection}>
          <h3>Monthly Trend (Average Score)</h3>
          {trendData && trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}`} />
                <RechartTooltip />
                <Bar dataKey="value" fill="#51CF66" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className={styles.noData}>No trend data available</div>
          )}
        </div>

        {/* Recent Feedback */}
        <div className={styles.recentFeedback}>
          <h3>Recent Feedback</h3>
          <div className={styles.feedbackList}>
            {recentFeedback && recentFeedback.length > 0 ? (
              recentFeedback.map((f, idx) => {
                // format time
                let timeLabel = "";
                try {
                  const d = toDate(f.time);
                  timeLabel = d ? d.toLocaleString() : String(f.time || "");
                } catch (e) {
                  timeLabel = String(f.time || "");
                }

                return (
                  <div key={idx} className={styles.feedbackItem}>
                    <div className={styles.feedbackHeader}>
                      <span className={styles.feedbackSentiment}>
                        {f.sentiment || ""}
                      </span>
                      <span className={styles.feedbackTime}>{timeLabel}</span>
                    </div>
                    <p className={styles.feedbackText}>{f.text || ""}</p>
                  </div>
                );
              })
            ) : (
              <div className={styles.noData}>No recent feedback</div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default HRDashboard;