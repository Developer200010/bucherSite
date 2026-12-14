import { AppProvider, useRoute } from './state'
import { Footer, Header, Toasts, TopBar, Empty, TextSizeControl, FontPicker, ThemePicker } from './components/ui'
import Home from './pages/Home'
import { GetStarted, Login, OwnerLogin, StaffLogin } from './pages/Auth'
import OwnerOnboarding from './pages/OwnerOnboarding'
import OwnerDashboard from './pages/OwnerDashboard'
import { StoreGate, StoreSelect } from './pages/Stores'
import { Collection, ProductPage } from './pages/Shop'
import { Cart, Checkout, MyOrders, OrderDetail } from './pages/Orders'
import Coordinator from './pages/Coordinator'
import Admin from './pages/Admin'
import ScrollFx from './components/ScrollFx'
import { CartUI } from './components/CartDrawer'

function Routes() {
  const { parts } = useRoute()
  const [a, b, c, d] = parts

  switch (a ?? '') {
    case '': return <Home />
    case 'login': return <Login />
    case 'staff': return <StaffLogin />
    case 'get-started': return <GetStarted />
    case 'owner':
      return b === 'onboard' ? <OwnerOnboarding /> : b === 'login' ? <OwnerLogin /> : <OwnerDashboard />
    case 'stores': return <StoreSelect />
    case 'store':
      return (
        <StoreGate storeId={b}>
          {(store) =>
            c === 'product' && d ? <ProductPage key={d} store={store} productId={d} />
              : <Collection key={store.id} store={store} />}
        </StoreGate>
      )
    case 'cart': return <Cart />
    case 'checkout': return <Checkout />
    case 'orders': return <MyOrders />
    case 'order': return <OrderDetail id={b} />
    case 'coordinator': return <Coordinator />
    case 'admin': return <Admin />
    default:
      return <div className="container section"><Empty title="Page not found" text="The page you're looking for doesn't exist." action={<a className="btn btn-outline" href="#/">Back home</a>} /></div>
  }
}

function Shell() {
  const { parts, path, query } = useRoute()
  const bare = parts[0] === 'login' || parts[0] === 'staff' || (parts[0] === 'owner' && (parts[1] === 'onboard' || parts[1] === 'login'))
  return (
    <>
      {!bare && <TopBar />}
      <Header />
      <main className={bare ? 'main-bare' : 'main'}><Routes /></main>
      <Footer />
      <Toasts />
      <TextSizeControl />
      <FontPicker />
      <ThemePicker />
      <CartUI />
      <ScrollFx routeKey={`${path}?${query.toString()}`} />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
