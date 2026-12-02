import React from 'react';
import {
  Banknote,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  Filter,
  Images,
  Inbox,
  LayoutDashboard,
  ListTodo,
  Mail,
  MapPin,
  Megaphone,
  Percent,
  PhoneCall,
  Star,
  Store,
  Tag,
  Users,
  Wallet,
} from 'lucide-react-native';
import { P } from '../services/permissions';
import {
  createArticle,
  createBlog,
  createBrand,
  createCategory,
  createCity,
  createCompany,
  createJob,
  createNews,
  createOffice,
  createPartner,
  createPaymentInfo,
  createStory,
  createTestimonial,
  createWebsiteRevenue,
  deleteArticle,
  deleteBlog,
  deleteCategory,
  deleteCity,
  deleteJob,
  deleteNews,
  deleteOffice,
  deletePartner,
  deletePaymentInfo,
  deleteStory,
  deleteTestimonial,
  deleteWebsiteRevenue,
  fetchAdvertisements,
  fetchArticles,
  fetchAssignedRequests,
  fetchBlogs,
  fetchBrands,
  fetchCategories,
  fetchCities,
  fetchCompanies,
  fetchCompanyEdit,
  fetchContacts,
  fetchDownloads,
  fetchEvents,
  fetchFranchise,
  fetchInvestorRequests,
  fetchJobs,
  fetchNews,
  fetchOffices,
  fetchPartners,
  fetchPaymentInfo,
  fetchProperties,
  fetchReports,
  fetchShows,
  fetchStories,
  fetchSubscribers,
  fetchTestimonials,
  fetchUsers,
  fetchWebsiteRevenue,
  updateArticle,
  updateBlog,
  updateBrand,
  updateCategory,
  updateCity,
  updateCompany,
  updateJob,
  updateNews,
  updateOffice,
  updatePartner,
  updatePaymentInfo,
  updateStory,
  updateTestimonial,
  updateUser,
} from '../services/moduleService';
import {
  createEmployeeRevenue,
  createExpenseCategory,
  createLedger,
  createPettyCash,
  createTransaction,
  deleteCommissionRule,
  deleteEmployeeRevenue,
  deleteExpenseCategory,
  deleteTransaction,
  fetchCheques,
  fetchCommissionReport,
  fetchCommissionRules,
  fetchEmployeeRevenue,
  fetchExpenseCategories,
  fetchInvoices,
  fetchLedgers,
  fetchPayrollEmployees,
  fetchPettyCash,
  fetchReceipts,
  fetchRecovery,
  fetchTransactions,
  saveCommissionRule,
  saveRecoveryNote,
  updateCheque,
  updateEmployeeRevenue,
  updateExpenseCategory,
  updateTransaction,
} from '../services/financeService';
import {
  fetchMonitoring,
  fetchRoles,
  fetchStaffRoles,
  fetchWhatsappConversations,
  fetchWhatsappTemplates,
} from '../services/operationsService';
import type {
  ModuleConfig,
  ModuleGroup,
  ModuleRoute,
} from './types';

export type SidebarIcon = React.ComponentType<{
  size?: number;
  color?: string;
}>;

export interface SidebarEntry {
  key: string;
  screen: ModuleRoute | 'Home' | 'Requests' | 'FollowUps' | 'CompanyMedia' | 'Tasks' | 'Meetings';
  label: string;
  hint: string;
  group: ModuleGroup;
  Icon: SidebarIcon;
  /** Shown when the employee has any of these permissions. */
  view: string[];
}

export const MODULE_CONFIGS: Record<ModuleRoute, ModuleConfig> = {
  Brands: {
    route: 'Brands',
    label: 'Brands',
    hint: 'Browse, add and edit brands',
    group: 'Directory',
    view: [P.brandsView],
    create: [P.brandsAdd],
    edit: [P.brandsEdit],
    load: fetchBrands,
    createFn: createBrand,
    updateFn: updateBrand,
    emptyMessage: 'No brands found.',
    detailTitle: 'Brand',
    fields: [
      { key: 'brand_name', label: 'Brand name', required: true },
      { key: 'brand_contactperson', label: 'Contact person' },
      { key: 'brand_mobile', label: 'Mobile' },
      { key: 'brand_email', label: 'Email' },
      { key: 'brand_status', label: 'Status', type: 'number' },
    ],
  },

  Properties: {
    route: 'Properties',
    label: 'Properties',
    hint: 'Property enquiries and listings',
    group: 'Directory',
    view: [P.propertiesView],
    load: fetchProperties,
    emptyMessage: 'No properties found.',
    presentation: {
      summary: [
        { label: 'Email', keys: ['pEmail', 'p_email', 'email'] },
        { label: 'Phone', keys: ['pPhone', 'p_phone', 'phone', 'contact'] },
        { label: 'City', keys: ['Pcity', 'p_city', 'city', 'city_name'] },
      ],
      searchKeys: [
        'pName',
        'p_name',
        'name',
        'pEmail',
        'email',
        'pPhone',
        'phone',
        'Pcity',
        'city',
      ],
    },
    fields: [
      { key: 'pName', label: 'Property name', required: true },
      { key: 'pEmail', label: 'Email', type: 'text' },
      { key: 'pPhone', label: 'Phone', type: 'text' },
      { key: 'Pcity', label: 'City', type: 'text' },
    ],
  },

  Reports: {
    route: 'Reports',
    label: 'Reports',
    hint: 'Team reports and summaries',
    group: 'Work',
    view: [P.reportsView],
    load: fetchReports,
    emptyMessage: 'No reports found.',
    presentation: {
      descriptionKeys: ['description', 'report_description'],
      searchKeys: ['title', 'report_title', 'name', 'description'],
    },
  },

  Jobs: {
    route: 'Jobs',
    label: 'Jobs',
    hint: 'Job openings and hiring',
    group: 'Work',
    view: [P.jobsView],
    create: [P.jobsAdd],
    edit: [P.jobsEdit],
    delete: [P.jobsDelete],
    load: fetchJobs,
    createFn: createJob,
    updateFn: updateJob,
    deleteFn: deleteJob,
    emptyMessage: 'No jobs found.',
    presentation: {
      summary: [
        {
          label: 'Brand',
          keys: ['j_brandName', 'j_brand_name', 'brand_name', 'company'],
        },
        { label: 'Salary', keys: ['j_salary', 'salary'] },
        {
          label: 'Qualification',
          keys: ['j_qualification', 'qualification'],
        },
      ],
      searchKeys: [
        'j_jobTitle',
        'job_title',
        'title',
        'j_brandName',
        'brand_name',
        'j_qualification',
      ],
    },
    fields: [
      { key: 'j_brandName', label: 'Brand name', required: true },
      { key: 'j_jobTitle', label: 'Job title', required: true },
      { key: 'j_salary', label: 'Salary', type: 'number' },
      { key: 'j_qualification', label: 'Qualification', type: 'text' },
    ],
  },

  Events: {
    route: 'Events',
    label: 'Events',
    hint: 'Events and expos',
    group: 'Content',
    view: [P.eventsView],
    load: fetchEvents,
    emptyMessage: 'No events found.',
    presentation: {
      summary: [
        { label: 'Date', keys: ['e_date', 'date', 'event_date'] },
        { label: 'Venue', keys: ['e_address', 'venue', 'event_venue'] },
      ],
      searchKeys: ['e_name', 'title', 'event_title', 'name', 'e_address', 'venue'],
    },
  },

  Companies: {
    route: 'Companies',
    label: 'Companies',
    hint: 'Company directory',
    group: 'Directory',
    view: [P.companiesView],
    create: [P.companiesAdd],
    edit: [P.companiesEdit],
    load: async (force?: boolean) => (await fetchCompanies(force)).rows,
    loadOptions: async () => {
      const { options } = await fetchCompanies();
      return { countries: options.countries, categories: options.categories };
    },
    loadEdit: async id => {
      const { values, options } = await fetchCompanyEdit(id);
      return { values, options: { countries: options.countries, categories: options.categories } };
    },
    createFn: createCompany,
    updateFn: updateCompany,
    emptyMessage: 'No companies found.',
    fields: [
      { key: 'co_name', label: 'Company name', required: true },
      {
        key: 'co_category_id',
        label: 'Category',
        type: 'select',
        optionsKey: 'categories',
      },
      {
        key: 'co_country_id',
        label: 'Country',
        type: 'select',
        optionsKey: 'countries',
      },
      { key: 'co_city', label: 'City' },
      { key: 'co_website_url', label: 'Website' },
      { key: 'co_status', label: 'Status', type: 'number' },
    ],
  },

  Users: {
    route: 'Users',
    label: 'Users',
    hint: 'Site users and accounts',
    group: 'Directory',
    view: [P.usersView],
    edit: [P.usersEdit],
    load: fetchUsers,
    updateFn: updateUser,
    emptyMessage: 'No users found.',
    fields: [
      { key: 'u_firstname', label: 'First name', required: true },
      { key: 'u_lastname', label: 'Last name' },
      { key: 'u_email', label: 'Email', required: true },
      { key: 'u_contact', label: 'Contact' },
      { key: 'u_city', label: 'City' },
      { key: 'u_company', label: 'Company' },
      { key: 'u_bio', label: 'Bio', type: 'multiline' },
      { key: 'status', label: 'Status (1 = may log in)', type: 'number' },
      { key: 'password', label: 'New password', type: 'text' },
    ],
  },

  Downloads: {
    route: 'Downloads',
    label: 'Downloads',
    hint: 'Downloadable resources',
    group: 'Content',
    view: [P.downloadsView],
    load: fetchDownloads,
    emptyMessage: 'No downloads found.',
    presentation: {
      summary: [
        { label: 'Status', keys: ['d_status', 'status'] },
        { label: 'Added', keys: ['d_date_added', 'date_added'] },
        { label: 'File', keys: ['d_file', 'file_name'] },
      ],
      descriptionKeys: ['d_description', 'description', 'desc'],
      searchKeys: ['d_name', 'name', 'd_description', 'd_file', 'd_date_added'],
      statusKeys: ['d_status', 'status'],
    },
  },

  Franchise: {
    route: 'Franchise',
    label: 'Franchise',
    hint: 'Franchise listings',
    group: 'Content',
    view: [P.resaleView],
    load: fetchFranchise,
    emptyMessage: 'No franchise listings found.',
    presentation: {
      summary: [
        { label: 'City', keys: ['city_name', 'city'] },
        { label: 'Category', keys: ['category_name', 'category'] },
      ],
      descriptionKeys: ['description', 'desc'],
      searchKeys: ['name', 'title', 'franchise_name', 'city_name', 'category_name'],
    },
  },

  Advertisements: {
    route: 'Advertisements',
    label: 'Advertisements',
    hint: 'Published adverts',
    group: 'Content',
    view: [P.adsView],
    load: fetchAdvertisements,
    emptyMessage: 'No advertisements found.',
    presentation: {
      summary: [
        { label: 'Company', keys: ['company_name', 'company'] },
        { label: 'Category', keys: ['category_name', 'category'] },
      ],
      descriptionKeys: ['description', 'desc'],
      searchKeys: ['title', 'name', 'ad_title', 'company_name', 'category_name'],
    },
  },

  Subscribers: {
    route: 'Subscribers',
    label: 'Subscribers',
    hint: 'Newsletter subscribers',
    group: 'Content',
    view: [P.subscribersView],
    load: fetchSubscribers,
    emptyMessage: 'No subscribers found.',
    presentation: {
      summary: [
        { label: 'Name', keys: ['name', 'sub_name'] },
        { label: 'Subscribed', keys: ['created', 'created_at', 'date'] },
      ],
      searchKeys: ['email', 'sub_email', 'name', 'created'],
    },
  },

  AssignedRequests: {
    route: 'AssignedRequests',
    label: 'All Leads',
    hint: 'Every lead in the admin scope',
    group: 'CRM',
    view: [P.leadsList],
    load: fetchAssignedRequests,
    emptyMessage: 'No leads found.',
    opensLead: true,
    presentation: {
      summary: [
        { label: 'Phone', keys: ['e_phonenumber', 'phone', 'contact'] },
        { label: 'Company', keys: ['co_name', 'brand', 'company_name'] },
        { label: 'Date', keys: ['e_date', 'date'] },
        { label: 'Stage', keys: ['pipeline', 'pipeline_name'] },
      ],
      descriptionKeys: ['req_comment', 'comment'],
      searchKeys: [
        'e_firstname',
        'e_lastname',
        'e_phonenumber',
        'co_name',
        'e_emailaddress',
      ],
    },
  },

  InvestorRequests: {
    route: 'InvestorRequests',
    label: 'Investor Requests',
    hint: 'Investor enquiries',
    group: 'CRM',
    view: [P.leadsList],
    load: fetchInvestorRequests,
    emptyMessage: 'No investor requests found.',
    opensLead: true,
    presentation: {
      summary: [
        { label: 'Phone', keys: ['e_phonenumber', 'phone', 'contact'] },
        { label: 'Company', keys: ['co_name', 'brand', 'company_name'] },
        { label: 'Date', keys: ['e_date', 'date'] },
        { label: 'Stage', keys: ['pipeline', 'pipeline_name'] },
      ],
      descriptionKeys: ['req_comment', 'comment', 'e_message', 'message'],
      searchKeys: [
        'e_firstname',
        'e_lastname',
        'e_phonenumber',
        'co_name',
        'e_emailaddress',
      ],
    },
  },

  Shows: {
    route: 'Shows',
    label: 'Shows',
    hint: 'Shows by city',
    group: 'Content',
    view: [P.showsView],
    load: () => Promise.resolve([]),
    emptyMessage: 'Enter a city to load its shows.',
    requiresCity: true,
    presentation: {
      summary: [
        { label: 'Venue', keys: ['venue', 'show_venue'] },
        { label: 'City', keys: ['city_name', 'city'] },
        { label: 'Date', keys: ['date', 'show_date'] },
      ],
      searchKeys: ['title', 'name', 'show_name', 'venue', 'city_name'],
    },
  },

  Categories: {
    route: 'Categories',
    label: 'Categories',
    hint: 'Website categories',
    group: 'Content',
    view: [P.categoriesView],
    create: [P.categoriesAdd],
    edit: [P.categoriesEdit],
    delete: [P.categoriesDelete],
    load: fetchCategories,
    createFn: createCategory,
    updateFn: updateCategory,
    deleteFn: deleteCategory,
    emptyMessage: 'No categories found.',
    presentation: {
      summary: [
        { label: 'Slug', keys: ['c_slug', 'slug'] },
        { label: 'Home', keys: ['c_place_home'] },
      ],
      searchKeys: ['c_name', 'name', 'c_slug', 'slug', 'c_description'],
    },
    fields: [
      { key: 'c_name', label: 'Name', required: true },
      { key: 'c_slug', label: 'Slug', required: true },
      { key: 'c_description', label: 'Description', type: 'multiline' },
      { key: 'c_place_home', label: 'Show on home (0/1)', type: 'number' },
    ],
  },

  Testimonials: {
    route: 'Testimonials',
    label: 'Testimonials',
    hint: 'Client testimonials',
    group: 'Content',
    view: [P.testimonialsView],
    create: [P.testimonialsAdd],
    edit: [P.testimonialsEdit],
    delete: [P.testimonialsDelete],
    load: fetchTestimonials,
    createFn: createTestimonial,
    updateFn: updateTestimonial,
    deleteFn: deleteTestimonial,
    emptyMessage: 'No testimonials found.',
    presentation: {
      summary: [
        { label: 'Position', keys: ['t_position', 'position'] },
        { label: 'Type', keys: ['t_type', 'type'] },
      ],
      descriptionKeys: ['t_description', 'description'],
      searchKeys: ['t_name', 'name', 't_position', 't_description'],
    },
    fields: [
      { key: 't_name', label: 'Name', required: true },
      {
        key: 't_description',
        label: 'Testimonial',
        type: 'multiline',
        required: true,
      },
      { key: 't_position', label: 'Position' },
      { key: 't_type', label: 'Type', type: 'number' },
      { key: 't_status', label: 'Status', type: 'number' },
    ],
  },

  Stories: {
    route: 'Stories',
    label: 'Success Stories',
    hint: 'Franchise success stories',
    group: 'Content',
    view: [P.storiesView],
    create: [P.storiesAdd],
    edit: [P.storiesEdit],
    delete: [P.storiesDelete],
    load: fetchStories,
    createFn: createStory,
    updateFn: updateStory,
    deleteFn: deleteStory,
    emptyMessage: 'No success stories found.',
    presentation: {
      summary: [
        { label: 'Brand', keys: ['story_brand'] },
        { label: 'City', keys: ['story_city'] },
      ],
      descriptionKeys: ['story_desc', 'description'],
      searchKeys: ['story_name', 'story_brand', 'story_city', 'story_desc'],
    },
    fields: [
      { key: 'story_name', label: 'Name', required: true },
      {
        key: 'story_desc',
        label: 'Story',
        type: 'multiline',
        required: true,
      },
      { key: 'story_city', label: 'City' },
      { key: 'story_brand', label: 'Brand' },
      { key: 'story_status', label: 'Status', type: 'number' },
    ],
  },

  Articles: {
    route: 'Articles',
    label: 'Articles',
    hint: 'Website articles',
    group: 'Content',
    view: [P.articlesView],
    create: [P.articlesAdd],
    edit: [P.articlesEdit],
    delete: [P.articlesDelete],
    load: fetchArticles,
    createFn: createArticle,
    updateFn: updateArticle,
    deleteFn: deleteArticle,
    emptyMessage: 'No articles found.',
    presentation: {
      summary: [{ label: 'Slug', keys: ['slug'] }],
      descriptionKeys: ['description'],
      searchKeys: ['title', 'slug', 'description'],
    },
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'slug', label: 'Slug', required: true },
      { key: 'description', label: 'Description', type: 'multiline' },
      { key: 'link', label: 'Link', type: 'multiline' },
      { key: 'status', label: 'Status', type: 'number' },
      {
        key: 'date2',
        label: 'Date',
        placeholder: 'YYYY-MM-DD HH:MM:SS',
      },
    ],
  },

  News: {
    route: 'News',
    label: 'News',
    hint: 'Website news',
    group: 'Content',
    view: [P.newsView],
    create: [P.newsAdd],
    edit: [P.newsEdit],
    delete: [P.newsDelete],
    load: fetchNews,
    createFn: createNews,
    updateFn: updateNews,
    deleteFn: deleteNews,
    emptyMessage: 'No news items found.',
    presentation: {
      summary: [{ label: 'Slug', keys: ['slug'] }],
      descriptionKeys: ['description'],
      searchKeys: ['title', 'slug', 'description'],
    },
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'slug', label: 'Slug', required: true },
      { key: 'description', label: 'Description', type: 'multiline' },
      { key: 'link', label: 'Link', type: 'multiline' },
      { key: 'status', label: 'Status', type: 'number' },
      {
        key: 'date2',
        label: 'Date',
        placeholder: 'YYYY-MM-DD HH:MM:SS',
      },
    ],
  },

  Blogs: {
    route: 'Blogs',
    label: 'Blogs',
    hint: 'Website blog posts',
    group: 'Content',
    view: [P.blogsView],
    create: [P.blogsAdd],
    edit: [P.blogsEdit],
    delete: [P.blogsDelete],
    load: fetchBlogs,
    createFn: createBlog,
    updateFn: updateBlog,
    deleteFn: deleteBlog,
    emptyMessage: 'No blog posts found.',
    presentation: {
      summary: [{ label: 'Slug', keys: ['slug'] }],
      descriptionKeys: ['description'],
      searchKeys: ['title', 'slug', 'description'],
    },
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'slug', label: 'Slug', required: true },
      {
        key: 'description',
        label: 'Description',
        type: 'multiline',
        required: true,
      },
      { key: 'link', label: 'Link', type: 'multiline' },
      { key: 'status', label: 'Status', type: 'number' },
      {
        key: 'date2',
        label: 'Date',
        placeholder: 'YYYY-MM-DD HH:MM:SS',
      },
    ],
  },

  Partners: {
    route: 'Partners',
    label: 'Partners',
    hint: 'Partner logos',
    group: 'Content',
    view: [P.partnersView],
    create: [P.partnersAdd],
    edit: [P.partnersEdit],
    delete: [P.partnersDelete],
    load: fetchPartners,
    createFn: createPartner,
    updateFn: updatePartner,
    deleteFn: deletePartner,
    emptyMessage: 'No partners found.',
    presentation: {
      searchKeys: ['partner_name', 'name'],
    },
    fields: [{ key: 'partner_name', label: 'Partner name', required: true }],
  },

  Cities: {
    route: 'Cities',
    label: 'Cities',
    hint: 'Cities used across the site',
    group: 'Directory',
    view: [P.citiesView],
    create: [P.citiesAdd],
    edit: [P.citiesEdit],
    delete: [P.citiesDelete],
    load: fetchCities,
    createFn: createCity,
    updateFn: updateCity,
    deleteFn: deleteCity,
    emptyMessage: 'No cities found.',
    presentation: {
      searchKeys: ['name', 'city_name'],
    },
    fields: [{ key: 'name', label: 'City name', required: true }],
  },

  Offices: {
    route: 'Offices',
    label: 'Offices',
    hint: 'Head office and branches',
    group: 'Directory',
    view: [P.officesView],
    create: [P.officesAdd],
    edit: [P.officesEdit],
    delete: [P.officesDelete],
    load: fetchOffices,
    createFn: createOffice,
    updateFn: updateOffice,
    deleteFn: deleteOffice,
    emptyMessage: 'No offices found.',
    presentation: {
      summary: [
        { label: 'Type', keys: ['type'] },
        { label: 'Address', keys: ['address'] },
      ],
      searchKeys: ['title', 'address', 'email', 'phone_primary'],
    },
    fields: [
      {
        key: 'type',
        label: 'Type',
        placeholder: 'head or branch',
        required: true,
      },
      { key: 'title', label: 'Title', required: true },
      {
        key: 'address',
        label: 'Address',
        type: 'multiline',
        required: true,
      },
      { key: 'google_map_url', label: 'Google Maps URL' },
      { key: 'phone_primary', label: 'Primary phone' },
      { key: 'phone_alt', label: 'Alternate phone' },
      { key: 'whatsapp', label: 'WhatsApp' },
      { key: 'email', label: 'Email' },
      { key: 'sort_order', label: 'Sort order', type: 'number' },
      { key: 'is_active', label: 'Active (0/1)', type: 'number' },
    ],
  },

  WebsiteRevenue: {
    route: 'WebsiteRevenue',
    label: 'Website Revenue',
    hint: 'Revenue entries from the website',
    group: 'Work',
    view: [P.websiteRevenueView],
    create: [P.websiteRevenueAdd],
    delete: [P.websiteRevenueDelete],
    load: fetchWebsiteRevenue,
    createFn: createWebsiteRevenue,
    deleteFn: deleteWebsiteRevenue,
    emptyMessage: 'No website revenue entries found.',
    presentation: {
      summary: [
        { label: 'Amount', keys: ['re_amount'] },
        { label: 'Date', keys: ['re_date'] },
        { label: 'Account', keys: ['on_account'] },
      ],
      searchKeys: ['re_company', 'on_account', 're_amount'],
    },
    fields: [
      { key: 're_company', label: 'Company', required: true },
      { key: 're_amount', label: 'Amount', required: true },
      { key: 'on_account', label: 'On account' },
      {
        key: 're_date',
        label: 'Date',
        placeholder: 'YYYY-MM-DD HH:MM:SS',
      },
    ],
  },

  PaymentInfo: {
    route: 'PaymentInfo',
    label: 'Payment Info',
    hint: 'Payment information entries',
    group: 'Work',
    view: [P.paymentInfoView],
    create: [P.paymentInfoAdd],
    edit: [P.paymentInfoEdit],
    delete: [P.paymentInfoDelete],
    load: fetchPaymentInfo,
    createFn: createPaymentInfo,
    updateFn: updatePaymentInfo,
    deleteFn: deletePaymentInfo,
    emptyMessage: 'No payment information found.',
    presentation: {
      summary: [{ label: 'Amount', keys: ['amount'] }],
      descriptionKeys: ['description', 'comment'],
      searchKeys: ['amount', 'description', 'comment'],
    },
    fields: [
      { key: 'amount', label: 'Amount', required: true },
      { key: 'description', label: 'Description', type: 'multiline' },
      { key: 'comment', label: 'Comment', type: 'multiline' },
    ],
  },

  Contacts: {
    route: 'Contacts',
    label: 'Contact Messages',
    hint: 'Messages from the website contact form',
    group: 'Work',
    view: [P.contactsView],
    load: fetchContacts,
    emptyMessage: 'No contact messages found.',
    presentation: {
      summary: [
        { label: 'Email', keys: ['cr_email', 'email'] },
        { label: 'Subject', keys: ['cr_subject', 'subject'] },
      ],
      descriptionKeys: ['cr_message', 'message'],
      searchKeys: ['cr_name', 'cr_email', 'cr_subject', 'cr_message'],
    },
  },

  Invoices: {
    route: 'Invoices',
    label: 'Invoices',
    hint: 'Invoices and their balances',
    group: 'Finance',
    view: [P.invoicesView],
    load: fetchInvoices,
    emptyMessage: 'No invoices found.',
    presentation: {
      summary: [
        { label: 'Invoice', keys: ['invoice_number', 'id'] },
        { label: 'Date', keys: ['invoice_date'] },
        { label: 'Total', keys: ['total'] },
        { label: 'Status', keys: ['status'] },
      ],
      searchKeys: ['bill_to', 'invoice_number', 'id'],
    },
  },

  Receipts: {
    route: 'Receipts',
    label: 'Receipts',
    hint: 'Payments received against invoices',
    group: 'Finance',
    view: [P.receiptsView],
    load: fetchReceipts,
    emptyMessage: 'No receipts found.',
    presentation: {
      summary: [
        { label: 'Receipt', keys: ['receipt_number', 'id'] },
        { label: 'Date', keys: ['created_at', 'cheque_date', 'payment_date'] },
        { label: 'Amount', keys: ['amount'] },
      ],
      searchKeys: ['received_from', 'bill_to', 'receipt_number'],
    },
  },

  Commission: {
    route: 'Commission',
    label: 'Commission',
    hint: 'Commission earned and paid',
    group: 'Finance',
    view: [P.commissionView],
    load: fetchCommissionReport,
    emptyMessage: 'No commission rows found.',
    presentation: {
      summary: [
        { label: 'Brand', keys: ['brand_name'] },
        { label: 'Employee', keys: ['employee_name', 'emp_name'] },
        { label: 'Status', keys: ['status'] },
        { label: 'Amount', keys: ['amount'] },
      ],
      searchKeys: ['brand_name', 'employee_name', 'emp_name', 'status'],
    },
  },

  CommissionRules: {
    route: 'CommissionRules',
    label: 'Commission Rules',
    hint: 'Per-brand commission rules',
    group: 'Finance',
    view: [P.commissionView],
    create: [P.commissionManage],
    delete: [P.commissionManage],
    load: fetchCommissionRules,
    createFn: saveCommissionRule,
    deleteFn: deleteCommissionRule,
    emptyMessage: 'No commission rules found.',
    presentation: {
      summary: [
        { label: 'Type', keys: ['commission_type'] },
        { label: 'Value', keys: ['commission_value'] },
        { label: 'Status', keys: ['status'] },
      ],
      searchKeys: ['brand_name', 'commission_type', 'status'],
    },
    fields: [
      { key: 'brand_name', label: 'Brand name', required: true },
      {
        key: 'commission_type',
        label: 'Type',
        placeholder: 'percentage or fixed',
        required: true,
      },
      {
        key: 'commission_value',
        label: 'Value',
        type: 'number',
        required: true,
      },
    ],
  },

  Transactions: {
    route: 'Transactions',
    label: 'Day Book',
    hint: 'Income, expense and transfer entries',
    group: 'Finance',
    view: [P.transactionsView],
    create: [P.transactionsAdd],
    edit: [P.transactionsEdit],
    delete: [P.transactionsDelete],
    load: fetchTransactions,
    createFn: createTransaction,
    updateFn: updateTransaction,
    deleteFn: deleteTransaction,
    emptyMessage: 'No transactions found.',
    presentation: {
      summary: [
        { label: 'Date', keys: ['transaction_date'] },
        { label: 'Type', keys: ['transaction_type'] },
        { label: 'Amount', keys: ['amount'] },
      ],
      descriptionKeys: ['description'],
      searchKeys: ['description', 'category', 'transaction_type'],
    },
    fields: [
      {
        key: 'transaction_date',
        label: 'Date',
        placeholder: 'YYYY-MM-DD',
        required: true,
      },
      {
        key: 'transaction_type',
        label: 'Type',
        placeholder: 'income, expense, transfer, payment',
        required: true,
      },
      { key: 'account_id', label: 'Account ID', type: 'number', required: true },
      { key: 'amount', label: 'Amount', type: 'number', required: true },
      {
        key: 'to_account_id',
        label: 'To account ID (transfer)',
        type: 'number',
      },
      { key: 'category', label: 'Category' },
      { key: 'description', label: 'Description', type: 'multiline' },
      {
        key: 'payment_method',
        label: 'Payment method',
        placeholder: 'cash, bank, cheque, card, other',
      },
    ],
  },

  Ledgers: {
    route: 'Ledgers',
    label: 'Ledgers',
    hint: 'Accounts and balances',
    group: 'Finance',
    view: [P.ledgersView],
    create: [P.ledgersManage],
    load: fetchLedgers,
    createFn: createLedger,
    emptyMessage: 'No ledger accounts found.',
    presentation: {
      summary: [
        { label: 'Code', keys: ['account_code'] },
        { label: 'Type', keys: ['account_type'] },
      ],
      searchKeys: ['account_name', 'account_code', 'account_type'],
    },
    fields: [
      { key: 'account_code', label: 'Account code', required: true },
      { key: 'account_name', label: 'Account name', required: true },
      {
        key: 'account_type',
        label: 'Type',
        placeholder: 'asset, liability, income, expense, equity',
        required: true,
      },
      { key: 'parent_id', label: 'Parent account ID', type: 'number' },
    ],
  },

  Cheques: {
    route: 'Cheques',
    label: 'Cheques',
    hint: 'Cheque clearing status',
    group: 'Finance',
    view: [P.chequesView],
    edit: [P.chequesEdit],
    load: fetchCheques,
    updateFn: updateCheque,
    emptyMessage: 'No cheques found.',
    presentation: {
      summary: [
        { label: 'Bank', keys: ['bank_name'] },
        { label: 'Amount', keys: ['amount'] },
        { label: 'Status', keys: ['status'] },
      ],
      searchKeys: ['cheque_number', 'bank_name', 'status'],
    },
    fields: [
      {
        key: 'status',
        label: 'Status',
        placeholder: 'cleared or bounced',
        required: true,
      },
      {
        key: 'clearing_date',
        label: 'Clearing date',
        placeholder: 'YYYY-MM-DD',
      },
    ],
  },

  PettyCash: {
    route: 'PettyCash',
    label: 'Petty Cash',
    hint: 'Small cash expenses',
    group: 'Finance',
    view: [P.pettyCashView],
    create: [P.pettyCashAdd],
    load: fetchPettyCash,
    createFn: createPettyCash,
    emptyMessage: 'No petty cash entries found.',
    presentation: {
      summary: [
        { label: 'Date', keys: ['transaction_date'] },
        { label: 'Category', keys: ['category'] },
        { label: 'Amount', keys: ['amount'] },
      ],
      descriptionKeys: ['description'],
      searchKeys: ['category', 'description'],
    },
    fields: [
      {
        key: 'transaction_date',
        label: 'Date',
        placeholder: 'YYYY-MM-DD',
        required: true,
      },
      { key: 'account_id', label: 'Account ID', type: 'number', required: true },
      { key: 'category', label: 'Category', required: true },
      { key: 'amount', label: 'Amount', type: 'number', required: true },
      { key: 'description', label: 'Description', type: 'multiline' },
    ],
  },

  ExpenseCategories: {
    route: 'ExpenseCategories',
    label: 'Expense Categories',
    hint: 'Categories for day-book entries',
    group: 'Finance',
    view: [P.expenseCategoriesManage],
    create: [P.expenseCategoriesManage],
    edit: [P.expenseCategoriesManage],
    delete: [P.expenseCategoriesManage],
    load: fetchExpenseCategories,
    createFn: createExpenseCategory,
    updateFn: updateExpenseCategory,
    deleteFn: deleteExpenseCategory,
    emptyMessage: 'No expense categories found.',
    presentation: {
      summary: [
        { label: 'Type', keys: ['type'] },
        { label: 'Status', keys: ['status'] },
      ],
      searchKeys: ['name', 'type', 'status'],
    },
    fields: [
      { key: 'name', label: 'Name', required: true },
      {
        key: 'type',
        label: 'Type',
        placeholder: 'expense or income',
        required: true,
      },
      { key: 'status', label: 'Status', placeholder: 'active or inactive' },
    ],
  },

  Recovery: {
    route: 'Recovery',
    label: 'Recovery',
    hint: 'Unpaid invoices and recovery notes',
    group: 'Finance',
    view: [P.recoveryView],
    edit: [P.recoveryEdit],
    load: fetchRecovery,
    updateFn: (id, values) => saveRecoveryNote(id, values.notes ?? ''),
    emptyMessage: 'No unpaid invoices found.',
    presentation: {
      summary: [
        { label: 'Total', keys: ['total'] },
        { label: 'Balance', keys: ['balance'] },
        { label: 'Status', keys: ['status'] },
      ],
      descriptionKeys: ['notes'],
      searchKeys: ['bill_to', 'brand', 'id'],
    },
    fields: [
      { key: 'notes', label: 'Recovery notes', type: 'multiline' },
    ],
  },

  EmployeeRevenue: {
    route: 'EmployeeRevenue',
    label: 'Employee Revenue',
    hint: 'Revenue attributed to employees',
    group: 'Finance',
    view: [P.employeeRevenueView],
    create: [P.employeeRevenueAdd],
    edit: [P.employeeRevenueEdit],
    delete: [P.employeeRevenueDelete],
    load: fetchEmployeeRevenue,
    createFn: createEmployeeRevenue,
    updateFn: updateEmployeeRevenue,
    deleteFn: deleteEmployeeRevenue,
    emptyMessage: 'No employee revenue found.',
    presentation: {
      summary: [
        { label: 'Date', keys: ['revenue_date'] },
        { label: 'Amount', keys: ['amount'] },
      ],
      descriptionKeys: ['notes'],
      searchKeys: ['employee_name', 'emp_name', 'revenue_date'],
    },
    fields: [
      { key: 'employee_id', label: 'Employee ID', type: 'number', required: true },
      {
        key: 'revenue_date',
        label: 'Date',
        placeholder: 'YYYY-MM-DD',
        required: true,
      },
      { key: 'amount', label: 'Amount', type: 'number', required: true },
      { key: 'notes', label: 'Notes', type: 'multiline' },
    ],
  },

  Payroll: {
    route: 'Payroll',
    label: 'Payroll',
    hint: 'Employees and salary details',
    group: 'Finance',
    view: [P.payrollView],
    load: fetchPayrollEmployees,
    emptyMessage: 'No payroll employees found.',
    presentation: {
      summary: [
        { label: 'Position', keys: ['a_position', 'position'] },
        { label: 'Salary', keys: ['salary'] },
        { label: 'Status', keys: ['status'] },
      ],
      searchKeys: ['name', 'emp_name', 'a_position', 'salary'],
    },
  },

  Monitoring: {
    route: 'Monitoring',
    label: 'Monitoring',
    hint: 'Online state, hours and calls',
    group: 'Work',
    view: [P.monitoringView],
    load: fetchMonitoring,
    emptyMessage: 'No monitoring rows found.',
    presentation: {
      summary: [
        { label: 'Status', keys: ['status', 'online'] },
        { label: 'Hours', keys: ['hours', 'active_hours'] },
        { label: 'Calls', keys: ['calls', 'call_count'] },
      ],
      searchKeys: ['name', 'emp_name', 'employee_name', 'status'],
    },
  },

  Roles: {
    route: 'Roles',
    label: 'Roles',
    hint: 'Roles and their permissions',
    group: 'Work',
    view: [P.rolesManage],
    load: fetchRoles,
    emptyMessage: 'No roles found.',
    presentation: {
      descriptionKeys: ['description'],
      searchKeys: ['name', 'role_name', 'description'],
    },
  },

  StaffRoles: {
    route: 'StaffRoles',
    label: 'Staff Roles',
    hint: 'Staff accounts and their roles',
    group: 'Work',
    view: [P.rolesManage],
    load: fetchStaffRoles,
    emptyMessage: 'No staff accounts found.',
    presentation: {
      summary: [
        { label: 'Email', keys: ['email', 'u_email'] },
        { label: 'Panel', keys: ['panel'] },
      ],
      searchKeys: ['name', 'u_name', 'email', 'u_email'],
    },
  },

  WhatsappChats: {
    route: 'WhatsappChats',
    label: 'WhatsApp Chats',
    hint: 'WhatsApp conversations',
    group: 'CRM',
    view: [P.whatsappView],
    load: fetchWhatsappConversations,
    emptyMessage: 'No WhatsApp conversations found.',
    presentation: {
      summary: [
        { label: 'Phone', keys: ['phone'] },
        { label: 'Last message', keys: ['last_message', 'last_message_text'] },
        { label: 'Unread', keys: ['unread', 'unread_count'] },
      ],
      searchKeys: ['name', 'contact_name', 'phone'],
    },
  },

  WhatsappTemplates: {
    route: 'WhatsappTemplates',
    label: 'WhatsApp Templates',
    hint: 'Approved message templates',
    group: 'Content',
    view: [P.whatsappView],
    load: fetchWhatsappTemplates,
    emptyMessage: 'No WhatsApp templates found.',
    presentation: {
      summary: [
        { label: 'Status', keys: ['status'] },
        { label: 'Category', keys: ['category'] },
        { label: 'Language', keys: ['language'] },
      ],
      searchKeys: ['name', 'template_name', 'category', 'status'],
    },
  },
};

/**
 * `Shows` is a special case: it needs a city path segment before it can load.
 * The screen handles that by calling `fetchShows(city)` itself.
 */
export const SHOWS_LOADER = fetchShows;

export const CORE_SIDEBAR_ENTRIES: SidebarEntry[] = [
  {
    key: 'home',
    screen: 'Home',
    label: 'Dashboard',
    hint: 'Overview & priorities',
    group: 'Overview',
    Icon: LayoutDashboard,
    view: [P.dashboardView],
  },
  {
    key: 'leads-filter',
    screen: 'Requests',
    label: 'Leads Filter',
    hint: 'Filter & qualify leads',
    group: 'CRM',
    Icon: Filter,
    view: [P.leadsView],
  },
  {
    key: 'followups',
    screen: 'FollowUps',
    label: 'Lead Follow-ups',
    hint: 'Leads to chase',
    group: 'CRM',
    Icon: PhoneCall,
    view: [P.followupsView],
  },
  {
    key: 'meetings',
    screen: 'Meetings',
    label: 'Meetings',
    hint: 'Team and brand meetings',
    group: 'CRM',
    Icon: CalendarClock,
    view: [P.meetingsView, P.brandsView],
  },
  {
    key: 'tasks',
    screen: 'Tasks',
    label: 'Tasks',
    hint: 'Assigned work items',
    group: 'Work',
    Icon: ListTodo,
    view: [P.tasksView],
  },
  {
    key: 'company-media',
    screen: 'CompanyMedia',
    label: 'Company Media',
    hint: 'Images, videos & PDFs',
    group: 'Content',
    Icon: Images,
    view: [P.companyMediaView],
  },
];

export const MODULE_SIDEBAR_ENTRIES: SidebarEntry[] = Object.values(
  MODULE_CONFIGS,
).map(config => ({
  key: config.route,
  screen: config.route,
  label: config.label,
  hint: config.hint,
  group: config.group,
  Icon: moduleIcon(config.route),
  view: config.view,
}));

function moduleIcon(route: ModuleRoute): SidebarIcon {
  switch (route) {
    case 'Brands':
      return Tag;
    case 'Properties':
      return MapPin;
    case 'Reports':
      return ClipboardList;
    case 'Jobs':
      return Briefcase;
    case 'Events':
      return CalendarDays;
    case 'Companies':
      return Building2;
    case 'Users':
      return Users;
    case 'Downloads':
      return Download;
    case 'Franchise':
      return Store;
    case 'Advertisements':
      return Megaphone;
    case 'Subscribers':
      return Mail;
    case 'AssignedRequests':
      return Inbox;
    case 'InvestorRequests':
      return FileText;
    case 'Shows':
      return CalendarDays;
    case 'Categories':
      return Tag;
    case 'Testimonials':
      return Star;
    case 'Stories':
      return FileText;
    case 'Articles':
      return FileText;
    case 'News':
      return FileText;
    case 'Blogs':
      return FileText;
    case 'Partners':
      return Users;
    case 'Cities':
      return MapPin;
    case 'Offices':
      return Building2;
    case 'WebsiteRevenue':
      return Briefcase;
    case 'PaymentInfo':
      return CreditCard;
    case 'Contacts':
      return Inbox;
    case 'Invoices':
      return FileText;
    case 'Receipts':
      return CreditCard;
    case 'Commission':
      return Percent;
    case 'CommissionRules':
      return Percent;
    case 'Transactions':
      return Wallet;
    case 'Ledgers':
      return BookOpen;
    case 'Cheques':
      return CreditCard;
    case 'PettyCash':
      return Banknote;
    case 'ExpenseCategories':
      return Tag;
    case 'Recovery':
      return Inbox;
    case 'EmployeeRevenue':
      return Briefcase;
    case 'Payroll':
      return Users;
    case 'Monitoring':
      return Briefcase;
    case 'Roles':
      return Users;
    case 'StaffRoles':
      return Users;
    case 'WhatsappChats':
      return PhoneCall;
    case 'WhatsappTemplates':
      return FileText;
    default:
      return FileText;
  }
}

export const GROUP_ORDER: ModuleGroup[] = [
  'Overview',
  'CRM',
  'Directory',
  'Work',
  'Finance',
  'Content',
];

export const ALL_SIDEBAR_ENTRIES: SidebarEntry[] = [
  ...CORE_SIDEBAR_ENTRIES,
  ...MODULE_SIDEBAR_ENTRIES,
];
