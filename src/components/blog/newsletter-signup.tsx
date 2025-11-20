"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader, Mail } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  getNewsletterFormConfig,
  subscribeToNewsletter,
} from "@/actions/newsletter";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PHONE_REGEX = /^[\d\s+\-()]+$/;

type NewsletterSignupProps = {
  className?: string;
  variant?: "inline" | "card";
};

type SubscriptionField = {
  name: string;
  label: string;
  type: "text" | "email" | "tel";
  required: boolean;
};

export function NewsletterSignup({
  className,
  variant = "card",
}: NewsletterSignupProps) {
  const [formConfig, setFormConfig] = useState<{
    fields: SubscriptionField[];
  } | null>(null);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch form configuration on mount
  useEffect(() => {
    async function fetchConfig() {
      try {
        const config = await getNewsletterFormConfig();
        setFormConfig(config);
      } catch (error) {
        console.error("Error fetching newsletter form config:", error);
        // Default to email-only on error
        setFormConfig({
          fields: [
            {
              name: "email",
              label: "Email",
              type: "email",
              required: true,
            },
          ],
        });
      } finally {
        setIsLoadingConfig(false);
      }
    }

    fetchConfig();
  }, []);

  // Helper to create schema for a single field
  const createFieldSchema = useCallback(
    (field: SubscriptionField): z.ZodTypeAny => {
      let fieldSchema: z.ZodTypeAny;

      switch (field.type) {
        case "email":
          fieldSchema = z.string().email("Invalid email address");
          break;
        case "tel":
          fieldSchema = z
            .string()
            .regex(PHONE_REGEX, "Invalid phone number")
            .optional();
          break;
        default:
          fieldSchema = z.string().optional();
      }

      if (field.required) {
        if (field.type === "email") {
          fieldSchema = z.string().email("Invalid email address");
        } else {
          fieldSchema = z.string().min(1, `${field.label} is required`);
        }
      }

      return fieldSchema;
    },
    []
  );

  // Create dynamic zod schema based on form config
  const formSchema = useMemo(() => {
    if (!formConfig) {
      return z.object({
        email: z.string().email("Invalid email address"),
      });
    }

    const schemaFields: Record<string, z.ZodTypeAny> = {
      email: z.string().email("Invalid email address"),
    };

    for (const field of formConfig.fields) {
      if (field.name === "email") {
        continue; // Already added
      }

      schemaFields[field.name] = createFieldSchema(field);
    }

    return z.object(schemaFields);
  }, [formConfig, createFieldSchema]);

  type FormData = z.infer<typeof formSchema>;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: useMemo(() => {
      const defaults: Record<string, string> = { email: "" };
      if (formConfig) {
        for (const field of formConfig.fields) {
          if (field.name !== "email") {
            defaults[field.name] = "";
          }
        }
      }
      return defaults as FormData;
    }, [formConfig]),
  });

  async function onSubmit(data: FormData) {
    setIsSubmitting(true);

    try {
      const result = await subscribeToNewsletter(data);

      if (result.success) {
        toast.success("Successfully subscribed to newsletter!");
        form.reset();
      } else {
        toast.error(result.error ?? "Failed to subscribe. Please try again.");
      }
    } catch (error) {
      console.error("Newsletter subscription error:", error);
      toast.error("Failed to subscribe. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Show loading state while fetching config
  if (isLoadingConfig || !formConfig) {
    return (
      <Card className={cn("hover-lift", className)}>
        <CardContent className="py-6">
          <div className="flex items-center justify-center">
            <Loader className="h-5 w-5 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (variant === "inline") {
    // Inline variant - simplified for email-only or minimal fields
    const _emailField = formConfig.fields.find((f) => f.name === "email");
    const otherFields = formConfig.fields.filter((f) => f.name !== "email");

    if (otherFields.length === 0) {
      // Email-only inline form
      return (
        <Form {...form}>
          <form
            className={cn("flex gap-2", className)}
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormControl>
                    <Input
                      className="flex-1"
                      disabled={isSubmitting}
                      placeholder="Enter your email"
                      type="email"
                      {...field}
                      value={String(field.value || "")}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button disabled={isSubmitting} type="submit">
              {isSubmitting ? (
                <Loader className="mr-2 h-4 w-4" />
              ) : (
                <Mail className="mr-2 h-4 w-4" />
              )}
              Subscribe
            </Button>
          </form>
        </Form>
      );
    }

    // If there are additional fields, fall back to card variant for better UX
  }

  return (
    <Card className={cn("hover-lift", className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-semibold tracking-tight">
          <Mail className="h-5 w-5 text-primary" />
          Newsletter
        </CardTitle>
        <CardDescription className="leading-relaxed">
          Get the latest articles and updates delivered to your inbox.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            {formConfig.fields.map((field) => (
              <FormField
                control={form.control}
                key={field.name}
                name={field.name}
                render={({ field: formField }) => (
                  <FormItem>
                    <FormLabel>
                      {field.label}
                      {field.required && (
                        <span className="text-destructive"> *</span>
                      )}
                    </FormLabel>
                    <FormControl>
                      <Input
                        disabled={isSubmitting}
                        placeholder={
                          field.type === "email"
                            ? "your.email@example.com"
                            : `Enter your ${field.label.toLowerCase()}`
                        }
                        type={field.type}
                        {...formField}
                        value={String(formField.value || "")}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
            <Button className="w-full" disabled={isSubmitting} type="submit">
              {isSubmitting ? (
                <>
                  <Loader className="mr-2 h-4 w-4" />
                  Subscribing...
                </>
              ) : (
                "Subscribe"
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
