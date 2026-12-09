export const money = n => '₹' + Number(n || 0).toLocaleString('en-IN')
export const day = d => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-')
export const label = s => String(s).replace(/_/g, ' ')
