const clause =
  'The supplier provides the services described in each order form, with reasonable skill and care, and keeps the customer informed of anything that could delay them. The customer gives the supplier the access and information it needs, on time, and pays each invoice within thirty days of receiving it.';

export const paragraphs = Array.from({ length: 9 }, (_, index) => `${index + 1}. ${clause}`);
