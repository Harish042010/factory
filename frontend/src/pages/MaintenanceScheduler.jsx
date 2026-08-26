import React, { useState, useEffect, useCallback } from "react";
import { useMachines } from "../context/MachineContext";
import {
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Play,
  Loader2,
} from "lucide-react";
import "./MaintenanceScheduler.css";

const API_URL = "http://localhost:3001/api/maintenance";

const MaintenanceScheduler = () => {
  const { machines } = useMachines();
  const [tasks, setTasks] = useState({ dueToday: [], upcoming: [], completed: [] });
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);

  const getMachineName = useCallback(
    (machineId) => {
      const m = machines?.find(
        (x) => x.id === machineId || x._id === machineId || x.machineId === machineId
      );
      return m?.name || m?.machineName || machineId;
    },
    [machines]
  );

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      if (Array.isArray(data)) {
        const now = new Date();
        const todayStr = now.toISOString().slice(0, 10);
        const dueToday = [];
        const upcoming = [];
        const completed = [];
        data.forEach((t) => {
          const st = (t.status || "").toUpperCase();
          if (st === "COMPLETED") {
            completed.push(t);
          } else if (t.date && t.date.slice(0, 10) === todayStr) {
            dueToday.push(t);
          } else {
            upcoming.push(t);
          }
        });
        setTasks({ dueToday, upcoming, completed });
      } else {
        setTasks(data);
      }
    } catch (err) {
      console.error("Failed to fetch maintenance tasks", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    const interval = setInterval(fetchTasks, 10000);
    return () => clearInterval(interval);
  }, [fetchTasks]);

  const updateTask = async (id, body) => {
    setActionId(id);
    try {
      await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      await fetchTasks();
    } catch (err) {
      console.error("Failed to update task", err);
    } finally {
      setActionId(null);
    }
  };

  const handleComplete = (id) => updateTask(id, { status: "COMPLETED" });
  const handleStart = (id) => updateTask(id, { status: "IN_PROGRESS" });

  const priorityClass = (p) => (p || "").toLowerCase();

  if (loading) {
    return (
      <div className="maintenance-page">
        <div className="loading-state">
          <Loader2 size={32} className="spin" />
          <span>Loading maintenance schedule...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="maintenance-page">
      <div className="page-header">
        <h1>Maintenance Scheduler</h1>
        <p className="subtitle">Condition-based task dispatching and tracking</p>
      </div>

      <div className="schedule-grid">
        <div className="schedule-column due-today-col">
          <div className="column-header">
            <AlertCircle size={20} className="col-icon warning" />
            <h2>Due Today</h2>
            <span className="task-count warning">{tasks.dueToday.length}</span>
          </div>
          <div className="task-list">
            {tasks.dueToday.map((task) => (
              <div key={task.id || task._id} className="task-card">
                <div className="task-header">
                  <span className="task-machine">{getMachineName(task.machineId || task.machine)}</span>
                  <span className={`task-priority ${priorityClass(task.priority)}`}>
                    {(task.priority || "MEDIUM").toUpperCase()}
                  </span>
                </div>
                <div className="task-body">
                  <h4>{task.task || task.description}</h4>
                  {task.time && (
                    <div className="task-time">
                      <Clock size={14} /> Est. {task.time}
                    </div>
                  )}
                  {task.date && <span className="task-date">{task.date}</span>}
                </div>
                <div className="task-footer">
                  {task.status !== "IN_PROGRESS" ? (
                    <button
                      className="start-btn"
                      disabled={actionId === (task.id || task._id)}
                      onClick={() => handleStart(task.id || task._id)}
                    >
                      <Play size={14} /> Start Task
                    </button>
                  ) : (
                    <button
                      className="complete-btn"
                      disabled={actionId === (task.id || task._id)}
                      onClick={() => handleComplete(task.id || task._id)}
                    >
                      <CheckCircle2 size={14} /> Mark Complete
                    </button>
                  )}
                </div>
              </div>
            ))}
            {tasks.dueToday.length === 0 && <div className="empty-col">No tasks due today</div>}
          </div>
        </div>

        <div className="schedule-column upcoming-col">
          <div className="column-header">
            <Calendar size={20} className="col-icon blue" />
            <h2>Upcoming</h2>
            <span className="task-count blue">{tasks.upcoming.length}</span>
          </div>
          <div className="task-list">
            {tasks.upcoming.map((task) => (
              <div key={task.id || task._id} className="task-card">
                <div className="task-header">
                  <span className="task-machine">{getMachineName(task.machineId || task.machine)}</span>
                  <span className={`task-priority ${priorityClass(task.priority)}`}>
                    {(task.priority || "MEDIUM").toUpperCase()}
                  </span>
                </div>
                <div className="task-body">
                  <h4>{task.task || task.description}</h4>
                  {task.time && (
                    <div className="task-time">
                      <Clock size={14} /> Est. {task.time}
                    </div>
                  )}
                  {task.date && <span className="task-date">{task.date}</span>}
                </div>
              </div>
            ))}
            {tasks.upcoming.length === 0 && <div className="empty-col">No upcoming tasks</div>}
          </div>
        </div>

        <div className="schedule-column completed-col">
          <div className="column-header">
            <CheckCircle2 size={20} className="col-icon healthy" />
            <h2>Completed</h2>
            <span className="task-count healthy">{tasks.completed.length}</span>
          </div>
          <div className="task-list">
            {tasks.completed.map((task) => (
              <div key={task.id || task._id} className="task-card completed">
                <div className="task-header">
                  <span className="task-machine">{getMachineName(task.machineId || task.machine)}</span>
                  <span className="task-date">{task.date}</span>
                </div>
                <div className="task-body">
                  <h4>{task.task || task.description}</h4>
                </div>
              </div>
            ))}
            {tasks.completed.length === 0 && <div className="empty-col">No completed tasks</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MaintenanceScheduler;
