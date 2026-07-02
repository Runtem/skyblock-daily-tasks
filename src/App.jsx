import { useEffect, useState } from "react";
import "./App.css";
import clock from "./assets/clock.svg";

const dailyTasks = [
    { text: "claim your minions" },
    { text: "check your forge" },
    { text: "complete the 4 daily HoTM commissions" },
    { text: "complete the 3 daily Agatha contests for extra HoTF xp" },
    { text: "check huntraps" },
    {
        text: "check garden",
        subtasks: [
            { text: "check pests" },
            { text: "check greenhouse" },
            { text: "check garden visitors" },
        ],
    },
    { text: "use ubik's cube to earn motes" },
    { text: "do your daily experiments"}
];

const STORAGE_KEY = "skyblock-daily-tasks";
const DATE_KEY = "skyblock-daily-date";

const getETDateString = () => {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
};

const getMsUntilNextETMidnight = () => {
    const now = new Date();

    const etNow = new Date(
        new Intl.DateTimeFormat("en-US", {
            timeZone: "America/New_York",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
        }).formatToParts
            ? new Intl.DateTimeFormat("en-US", {
                  timeZone: "America/New_York",
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                  hour12: false,
              }).format(new Date())
            : now,
    );

    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    })
        .format(now)
        .split("/");

    const etDate = new Date(
        new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" })),
    );

    const nextMidnight = new Date(etDate);
    nextMidnight.setHours(24, 0, 0, 0);

    return nextMidnight - etDate;
};

const formatTime = (ms) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));

    const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(
        2,
        "0",
    );
    const seconds = String(totalSeconds % 60).padStart(2, "0");

    return `${hours}:${minutes}:${seconds}`;
};

function App() {
    const [checked, setChecked] = useState(() => {
        const savedDate = localStorage.getItem(DATE_KEY);
        const today = getETDateString();

        if (savedDate !== today) {
            localStorage.setItem(DATE_KEY, today);
            localStorage.removeItem(STORAGE_KEY);
            return {};
        }

        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
        } catch {
            return {};
        }
    });

    const [timeLeft, setTimeLeft] = useState(getMsUntilNextETMidnight());

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
    }, [checked]);

    useEffect(() => {
        const interval = setInterval(() => {
            const remaining = getMsUntilNextETMidnight();
            setTimeLeft(remaining);

            const today = getETDateString();
            const savedDate = localStorage.getItem(DATE_KEY);

            if (savedDate !== today) {
                localStorage.setItem(DATE_KEY, today);
                localStorage.removeItem(STORAGE_KEY);
                setChecked({});
            }
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const areAllSubtasksChecked = (task, id) => {
        if (!task.subtasks || task.subtasks.length === 0) {
            return !!checked[id];
        }

        return task.subtasks.every((subtask, index) =>
            areAllSubtasksChecked(subtask, `${id}-${index}`),
        );
    };

    const updateTaskAndChildren = (task, id, value) => {
        const updates = {};

        if (!task.subtasks || task.subtasks.length === 0) {
            updates[id] = value;
            return updates;
        }

        task.subtasks.forEach((subtask, index) => {
            Object.assign(
                updates,
                updateTaskAndChildren(subtask, `${id}-${index}`, value),
            );
        });

        return updates;
    };

    const getLeafTasks = (tasks) => {
        const leafIds = [];

        const walk = (task, id) => {
            const hasSubtasks =
                Array.isArray(task.subtasks) && task.subtasks.length > 0;

            if (!hasSubtasks) {
                leafIds.push(id);
                return;
            }

            task.subtasks.forEach((sub, index) => {
                walk(sub, `${id}-${index}`);
            });
        };

        tasks.forEach((task, index) => {
            walk(task, `${index}`);
        });

        return leafIds;
    };

    const leafTaskIds = getLeafTasks(dailyTasks);
    const totalTasks = leafTaskIds.length;
    const completedTasks = leafTaskIds.filter((id) => checked[id]).length;

    const TaskItem = ({ task, id }) => {
        const hasSubtasks =
            Array.isArray(task.subtasks) && task.subtasks.length > 0;

        const isChecked = hasSubtasks
            ? areAllSubtasksChecked(task, id)
            : !!checked[id];

        const handleChange = (event) => {
            const nextChecked = event.target.checked;

            if (hasSubtasks) {
                setChecked((prev) => ({
                    ...prev,
                    ...updateTaskAndChildren(task, id, nextChecked),
                }));
            } else {
                setChecked((prev) => ({
                    ...prev,
                    [id]: nextChecked,
                }));
            }
        };

        return (
            <div className="task">
                <div className={`task-row ${isChecked ? "done" : ""}`}>
                    <input
                        type="checkbox"
                        id={id}
                        checked={isChecked}
                        onChange={handleChange}
                    />
                    <label>{task.text}</label>
                </div>

                {hasSubtasks && !areAllSubtasksChecked(task, id) && (
                    <div className="subtasks">
                        {task.subtasks.map((subtask, index) => (
                            <TaskItem
                                key={`${id}-${index}`}
                                task={subtask}
                                id={`${id}-${index}`}
                            />
                        ))}
                    </div>
                )}
            </div>
        );
    };
    return (
        <div className="container">
            <h2>skyblock daily tasks</h2>

            <div className="checklist">
                {dailyTasks.map((task, index) => (
                    <TaskItem key={index} task={task} id={`${index}`} />
                ))}
            </div>
            <p className="progress">
                {completedTasks}/{totalTasks} tasks completed
            </p>
            {completedTasks === totalTasks && (
                <p className="congrats">all tasks done! sweet!</p>
            )}
            <div className="countdown">
                <img src={clock} alt="Clock" width={24} height={24} />
                next reset in {formatTime(timeLeft)}
            </div>
        </div>
    );
}

export default App;
