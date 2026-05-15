type ActionLogProps = {
  logs: string[]
}

export function ActionLog({ logs }: ActionLogProps) {
  return (
    <section className="panel log-panel">
      <div className="panel-title">行动日志</div>
      <div className="log-list">
        {logs.length === 0 ? <p className="muted">暂无记录</p> : logs.slice(-80).map((log, index) => <p key={`${log}-${index}`}>{log}</p>)}
      </div>
    </section>
  )
}
