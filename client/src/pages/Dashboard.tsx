import { ActivityIcon, CheckCircleIcon, ClockIcon, SendIcon, Share2Icon } from "lucide-react"
import { useEffect, useState } from "react"
import api from "../api/axios"

type Activity = {
  _id: string
  actionType: string
  createdAt: string
  description: string
}

type Summary = {
  scheduled: number
  published: number
  connectedAccounts: number
  activities: Activity[]
}

const Dashboard = () => {
  const [stats, setStats] = useState<Summary | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    Promise.all([
      api.get<{status: string}[]>("/api/posts", options),
      api.get<{status: string}[]>("/api/accounts", options),
      api.get<Activity[]>("/api/activity", options),
    ]).then(([posts, accounts, activity]) => {
      if (controller.signal.aborted) return
      setStats({
        scheduled: posts.data.filter(p => p.status === "scheduled").length,
        published: posts.data.filter(p => p.status === "published").length,
        connectedAccounts: accounts.data.filter(a => a.status === "connected").length,
        activities: activity.data,
      })
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [])

  if (failed) return <p role="alert">Could not load the dashboard. Check your connection and reload.</p>
  if (!stats) return <p role="status">Loading dashboard…</p>

  const { activities } = stats
  const statCards = [
    {
      label: "Scheduled Posts",
      value: stats.scheduled,
      icon: ClockIcon,
    },
    {
      label: "Published Posts",
      value: stats.published,
      icon: CheckCircleIcon,
    },
    {
      label: "Connected Accounts",
      value: stats.connectedAccounts,
      icon: Share2Icon,
    },
  ]

  return (
    <div className="space-y-8">
      {/* Welcome bar */}
      <div>
        <h2 className="text-2xl text-slate-900">Welcome back</h2>
        <p className="text-slate-500 text-sm mt-0.5">Review your queue and recent account activity.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {statCards.map((card)=>(
          <div key={card.label} className="bg-white hover:bg-green-50 relative border border-slate-200 rounded-2xl p-5 hover:border-green-200 transition-all">
            <div className="flex items-center justify-between mb-4">

              <div className="text-3xl font-medium text-slate-800 tabular-nums">{card.value}</div>

              <card.icon className="size-5 text-green-600" aria-hidden="true" />
            </div>
            <p className="text-sm text-slate-500 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Activity Feed */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2 className="text-slate-900">Recent Activity</h2>
            <span className="text-sm text-slate-400">{activities.length} {activities.length === 1 ? "event" : "events"}</span>
        </div>

        {activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6">
            <div className="size-12 bg-slate-100 rounded-xl flex items-center justify-center mb-3">
              <ActivityIcon className="size-6 text-slate-400"/>
            </div>
            <p className="text-slate-500">No activity yet</p>
            <p className="text-slate-400 text-sm mt-1">Published posts and automatic replies appear here when available.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {activities.map((activity)=>(
              <div key={activity._id} className="flex items-start gap-4 px-6 py-4 hover:bg-slate-50/50 transition-colors">
                <div className="size-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-zinc-100 text-zinc-600">
                  <SendIcon className="size-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                      {activity.actionType === "POST_PUBLISHED" ? "Published" :
                        activity.actionType === "AI_REPLY" ? "AI reply" : "Activity"}
                    </span>
                    <span className="text-xs text-slate-400 shrink-0">{new Date(activity.createdAt).toLocaleString()}</span>
                  </div>
                    <p className="text-sm text-slate-600">{activity.description}</p>
                </div>
              </div>
            ))}

          </div>
        )}
      </div>

    </div>
  )
}

export default Dashboard