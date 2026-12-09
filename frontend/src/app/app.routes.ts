
import { Routes } from '@angular/router';

import { Home } from './pages/home/home';
import { Desserts } from './pages/desserts/desserts';
import { Cart } from './pages/cart/cart';
import { Checkout } from './pages/checkout/checkout';
import { OrderConfirmation } from './pages/order-confirmation/order-confirmation';

import { ProductDetails } from './pages/product-details/product-details';

import { AdminLogin } from './pages/admin-login/admin-login';
import { AdminDashboard } from './pages/admin-dashboard/admin-dashboard';
import { adminGuard } from './guards/admin-guard';

import { Register } from './pages/client/register/register';
import { Login } from './pages/client/login/login';
import { Dashboard } from './pages/client/dashboard/dashboard';

export const routes: Routes = [

  // ACCUEIL
  {
    path: '',
    component: Home
  },

  // DESSERTS
  {
    path: 'desserts',
    component: Desserts
  },

  // PANIER
  {
    path: 'cart',
    component: Cart
  },

  // CHECKOUT
  {
    path: 'checkout',
    component: Checkout
  },

  // CONFIRMATION COMMANDE
  {
    path: 'order-confirmation',
    component: OrderConfirmation
  },

  // DÉTAILS PRODUIT
  {
    path: 'produit/:id',
    component: ProductDetails
  },

  // INSCRIPTION CLIENT
  {
    path: 'client/register',
    component: Register
  },

  // CONNEXION CLIENT
  {
    path: 'client/login',
    component: Login
  },

  // CONNEXION ADMIN
  {
    path: 'admin/login',
    component: AdminLogin
  },

  // DASHBOARD ADMIN
  {
    path: 'admin/dashboard',
    component: AdminDashboard,
    canActivate: [adminGuard]
  },
  {
  path: 'client/dashboard',
  component: Dashboard
},

  // ROUTE INCONNUE : TOUJOURS EN DERNIER
  {
    path: '**',
    redirectTo: ''
  }

];
