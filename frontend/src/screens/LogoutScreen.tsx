export function LogoutScreen({ onConfirm }: { onConfirm: () => void }) {
  return (
    <section className="screen logout">
      <h1 className="logout-heading">Вы действительно хотите выйти с вашей учетной записи?</h1>
      <div className="logout-warning">
        <p>при выходе с акаунта, система</p>
        <p>
          забудет вашу учетную запись Pocket Option, а так же историю сделок, настройки стратегии и
          аналитику .{' '}
        </p>
      </div>
      <button className="logout-confirm" type="button" onClick={onConfirm}>
        {'Да,  я хочу выйти'}
      </button>
    </section>
  )
}
