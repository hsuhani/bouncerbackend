import { z } from "zod";


// Aadhaar number validation
const aadhaarNumberSchema = z.string()
    .regex(
        /^[2-9]\d{11}$/,
        "Enter a valid 12-digit Aadhaar format"
    );


// CREATE KYC VALIDATION
export const createKycSchema = z.object({

    aadhaarNumber: aadhaarNumberSchema

}).strict();


// UPDATE KYC VALIDATION
export const updateKycSchema = z.object({

    aadhaarNumber: aadhaarNumberSchema.optional()

}).strict();