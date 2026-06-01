import { serve } from
"https://deno.land/std@0.168.0/http/server.ts";

serve(async (req) => {

  try {

    const { reference } =
      await req.json();

    const PAYSTACK_SECRET_KEY =
      Deno.env.get("PAYSTACK_SECRET_KEY");

    // VERIFY TRANSACTION
    const response = await fetch(

      `https://api.paystack.co/transaction/verify/${reference}`,

      {

        method: "GET",

        headers: {

          Authorization:
            `Bearer ${PAYSTACK_SECRET_KEY}`,

          "Content-Type":
            "application/json",

        },

      }

    );

    const data =
      await response.json();

    return new Response(

      JSON.stringify(data),

      {

        headers: {

          "Content-Type":
            "application/json",

        },

        status: 200,

      }

    );

  }

  catch (error) {

    return new Response(

      JSON.stringify({

        error: error.message

      }),

      {

        headers: {

          "Content-Type":
            "application/json",

        },

        status: 500,

      }

    );

  }

});

