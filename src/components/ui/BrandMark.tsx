import logo from '../../../assets/logo.jpeg'

export function BrandMark() {
  return (
    <img
      src={logo}
      alt="شعار جمعية علوم الحاسوب IEEE"
      className="h-20 w-20 rounded-2xl border border-border bg-surface object-contain p-2"
    />
  )
}
