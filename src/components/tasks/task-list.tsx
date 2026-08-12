import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { userById } from "@/lib/tasks/directory";
import { formatDate, formatSlot } from "@/lib/tasks/store";
import { isOverdue, statusDef, type Task } from "@/lib/tasks/types";
import { PriorityChip, StatusChip, UserAvatar } from "./task-primitives";

import { TaskAssigneeSelector } from "./task-assignee-selector";
import { TaskProjectSelector } from "./task-project-selector";

type SortKey = "title" | "priority" | "status" | "due_at" | "scheduled_start_at" | "project_label" | "assigned_user_id";

const PRIORITY_RANK: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 };

/** Sortable task table shared by My Tasks list view and management list mode. */
export function TaskList({
  tasks,
  onOpen,
  showAssignee = true,
  onAssign,
  onProject,
}: {
  tasks: Task[];
  onOpen: (task: Task) => void;
  showAssignee?: boolean;
  onAssign?: (taskId:string,userId:string|null)=>Promise<void>;
  onProject?: (taskId:string,projectId:string|null)=>Promise<void>;
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "due_at",
    dir: "asc",
  });
  const [optimisticAssignees,setOptimisticAssignees]=useState<Record<string,string|null>>({});
  const [assigning,setAssigning]=useState<string|null>(null);
  const clearOptimistic=(taskId:string)=>setOptimisticAssignees((value)=>{const next={...value};delete next[taskId];return next});
  const assign=async(task:Task,userId:string|null)=>{if(!onAssign||assigning)return;setAssigning(task.id);setOptimisticAssignees((value)=>({...value,[task.id]:userId}));try{await onAssign(task.id,userId)}catch{/* The task store presents the server authorization/error toast. */}finally{clearOptimistic(task.id);setAssigning(null)}};

  const sorted = [...tasks].sort((a, b) => {
    const dir = sort.dir === "asc" ? 1 : -1;
    switch (sort.key) {
      case "priority":
        return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * dir;
      case "status":
        return (statusDef(a.status).order - statusDef(b.status).order) * dir;
      case "due_at":
      case "scheduled_start_at": {
        const av = a[sort.key] ? new Date(a[sort.key] as string).getTime() : Infinity;
        const bv = b[sort.key] ? new Date(b[sort.key] as string).getTime() : Infinity;
        return (av - bv) * dir;
      }
      default:
        return String(a[sort.key] ?? "").localeCompare(String(b[sort.key] ?? "")) * dir;
    }
  });

  const header = (key: SortKey, label: string) => (
    <th className="border-b border-cc-border-soft pb-2 pr-4 text-left">
      <button
        type="button"
        onClick={() =>
          setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }))
        }
        className={cn(
          "inline-flex items-center gap-1 text-[10.5px] font-medium uppercase tracking-[0.12em] transition-colors",
          sort.key === key ? "text-cc-text" : "text-cc-muted hover:text-cc-text",
        )}
      >
        {label}
        {sort.key === key ? (
          sort.dir === "asc" ? (
            <ArrowUp className="size-3" />
          ) : (
            <ArrowDown className="size-3" />
          )
        ) : null}
      </button>
    </th>
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1080px] border-collapse">
        <thead>
          <tr>
            {header("title", "Task")}
            {header("priority", "Priority")}
            {header("status", "Status")}
            {header("due_at", "Due date")}
            {header("scheduled_start_at", "Scheduled")}
            {header("project_label", "Project")}
            {showAssignee ? header("assigned_user_id", "Assigned to") : null}
            <th className="border-b border-cc-border-soft pb-2 text-left text-[10.5px] font-medium uppercase tracking-[0.12em] text-cc-muted">
              Created by
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((task) => (
            <tr
              key={task.id}
              onClick={() => onOpen(task)}
              className="cursor-pointer transition-colors hover:bg-white/[0.03]"
            >
              <td className="border-b border-cc-border-soft py-2.5 pr-4 text-[12.5px] text-cc-text">
                {task.title}
              </td>
              <td className="border-b border-cc-border-soft py-2.5 pr-4">
                <PriorityChip priority={task.priority} />
              </td>
              <td className="border-b border-cc-border-soft py-2.5 pr-4">
                <StatusChip status={task.status} />
              </td>
              <td
                className={cn(
                  "border-b border-cc-border-soft py-2.5 pr-4 text-[12px]",
                  isOverdue(task) ? "text-red-400" : "text-cc-muted",
                )}
              >
                {formatDate(task.due_at)}
              </td>
              <td className="border-b border-cc-border-soft py-2.5 pr-4 text-[12px] text-cc-muted">
                {task.scheduled_start_at
                  ? formatSlot(task.scheduled_start_at, task.scheduled_end_at)
                  : "Unscheduled"}
              </td>
              <td onClick={(event)=>event.stopPropagation()} className="border-b border-cc-border-soft py-2 pr-4 text-[12px] text-cc-muted">{onProject?<TaskProjectSelector value={task.project_id} label={task.project_label} onChange={(projectId)=>void onProject(task.id,projectId).catch(()=>{/* The task store presents the server error. */})}/>:task.project_label??"—"}</td>
              {showAssignee ? <td onClick={(event)=>event.stopPropagation()} className="border-b border-cc-border-soft py-2 pr-4 text-cc-muted">{onAssign?<TaskAssigneeSelector compact value={Object.prototype.hasOwnProperty.call(optimisticAssignees,task.id)?optimisticAssignees[task.id]!:task.assigned_user_id} onChange={(userId)=>void assign(task,userId)} disabled={assigning===task.id}/>:<span className="flex items-center gap-2 text-[12px]"><UserAvatar userId={task.assigned_user_id} size={20}/>{userById(task.assigned_user_id)?.name.split(" ")[0]??"Unassigned"}</span>}</td>:null}
              <td className="border-b border-cc-border-soft py-2.5 text-[12px] text-cc-muted">
                {userById(task.created_by)?.name.split(" ")[0] ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {sorted.length === 0 ? (
        <p className="py-10 text-center text-[12.5px] text-cc-muted">No tasks match these filters.</p>
      ) : null}
    </div>
  );
}
