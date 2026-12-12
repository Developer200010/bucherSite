import { AppProvider, useRoute } from './state'
import { Footer, Header, Toasts, TopBar, Empty, TextSizeControl, FontPicker } from './components/ui'
import Home from './pages/Home'
import { Login, StaffLogin } from './pages/Auth'
import { StoreGate, StoreHome, StoreSelect } from './pages/Stores'
import { Collection, ProductPage } from './pages/Shop'
import { Cart, Checkout, MyOrders, OrderDetail } from './pages/Orders'
import Coordinator from './pages/Coordinator'
import Admin from './pages/Admin'
import ScrollFx from './components/ScrollFx'

function Routes() {
  const { parts } = useRoute()
  const [a, b, c, d] = parts

  switch (a ?? '') {
    case '': return <Home />
    case 'login': return <Login />
    case 'staff': return <StaffLogin />
    case 'stores': return <StoreSelect />
    case 'store':
      return (
        <StoreGate storeId={b}>
          {(store) =>
            c === 'shop' ? <Collection key={store.id} store={store} />
              : c === 'product' && d ? <ProductPage key={d} store={store} productId={d} />
              : <StoreHome store={store} />}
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
  const bare = parts[0] === 'login' || parts[0] === 'staff'
  return (
    <>
      {!bare && <TopBar />}
      <Header />
      <main className={bare ? 'main-bare' : 'main'}><Routes /></main>
      <Footer />
      <Toasts />
      <TextSizeControl />
      <FontPicker />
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
