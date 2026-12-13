import type { ReactNode } from 'react'

type StateScreenProps = {
  message: string
  isError?: boolean
  actions?: ReactNode
}

export function StateScreen({ message, isError = false, actions }: StateScreenProps) {
  return (
    <div className="state-screen" role={isError ? 'alert' : 'status'}>
      <div className="state-screen-inner">
        <p className={`state-message${isError ? ' state-message-error' : ''}`}>{message}</p>
        {actions !== undefined && <div className="state-actions">{actions}</div>}
      </div>
    </div>
  )
}
